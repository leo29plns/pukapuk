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

const cliPath = fileURLToPath(
  new URL("../dist/identity/presentation/user-create.cli.js", import.meta.url),
);

const runCli = (
  dataDir: string,
  username: string,
  password: string,
): Promise<CliResult> =>
  new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [cliPath, username], {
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
