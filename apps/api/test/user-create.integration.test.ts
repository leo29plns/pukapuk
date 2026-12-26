import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

interface CliResult {
  code: number | null;
  stdout: string;
  stderr: string;
}

const cliPath = (command: string): string =>
  fileURLToPath(
    new URL(`../dist/identity/presentation/${command}.cli.js`, import.meta.url),
  );

const runCli = (
  dataDir: string,
  username: string,
  password: string,
  command = "user-create",
): Promise<CliResult> =>
  new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [cliPath(command), username], {
      env: { ...process.env, DATA_DIR: dataDir, NODE_ENV: "test" },
      stdio: ["pipe", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", (chunk: string) => {
      stdout += chunk;
    });
    child.stderr.on("data", (chunk: string) => {
      stderr += chunk;
    });
    child.on("error", reject);
    child.on("close", (code) => {
      resolve({ code, stdout, stderr });
    });
    child.stdin.end(`${password}\n`);
  });

describe("user:password command", () => {
  it("replaces a forgotten password, and explains a refusal", async () => {
    const directory = await mkdtemp(join(tmpdir(), "pukapuk-cli-"));
    const reset = (username: string, password: string) =>
      runCli(directory, username, password, "user-password");
    try {
      await runCli(directory, "alice", "test-password");
      expect(await reset("alice", "a-better-secret")).toMatchObject({
        code: 0,
        stdout: "Password of alice changed\n",
      });
      const unknown = await reset("bob", "a-better-secret");
      expect(unknown).toMatchObject({ code: 1 });
      expect(unknown.stderr).toContain("User bob does not exist");
      const short = await reset("alice", "short");
      expect(short).toMatchObject({ code: 1 });
      expect(short.stderr).toContain("8 to 256 characters");
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });
});

describe("user:create command", () => {
  it("reads the password from stdin and rejects duplicate usernames", async () => {
    const directory = await mkdtemp(join(tmpdir(), "pukapuk-cli-"));
    try {
      const created = await runCli(directory, "alice", "test-password");
      expect(created.code).toBe(0);
      expect(created.stdout).toContain("User alice created");

      const duplicate = await runCli(directory, "alice", "test-password");
      expect(duplicate.code).toBe(1);
      expect(duplicate.stderr).toContain("User alice already exists");
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });
});
