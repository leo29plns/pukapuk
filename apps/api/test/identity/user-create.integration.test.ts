import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { puka } from "../helpers/puka.js";

const runCli = (
  dataDir: string,
  username: string,
  password: string,
  command = "user:create",
) => puka(dataDir, [command, username], { input: `${password}\n` });

describe("user:password command", () => {
  it("replaces a forgotten password, and explains a refusal", async () => {
    const directory = await mkdtemp(join(tmpdir(), "pukapuk-cli-"));
    const reset = (username: string, password: string) =>
      runCli(directory, username, password, "user:password");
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

describe("user:admin command", () => {
  it("names an administrator, then takes the right back", async () => {
    const directory = await mkdtemp(join(tmpdir(), "pukapuk-cli-"));
    try {
      const admin = (...args: string[]) =>
        puka(directory, ["user:admin", ...args]);
      expect(
        await puka(directory, ["user:create", "alice", "--admin"], {
          input: "test-password\n",
        }),
      ).toMatchObject({ stdout: "User alice created as an administrator\n" });
      expect(await admin("alice", "--revoke")).toMatchObject({
        code: 0,
        stdout: "alice is no longer an administrator\n",
      });
      expect(await admin("alice")).toMatchObject({
        stdout: "alice is now an administrator\n",
      });
      expect(await admin("bob")).toMatchObject({ code: 1 });
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });
});

describe("puka", () => {
  it("lists its commands and explains a wrong use", async () => {
    const directory = await mkdtemp(join(tmpdir(), "pukapuk-cli-"));
    try {
      const help = await puka(directory, []);
      expect(help).toMatchObject({ code: 0, stderr: "" });
      expect(help.stdout).toContain("user:create <username> [--admin]");
      expect(help.stdout).toContain("storage:migrate [--remove-local]");
      const unknown = await puka(directory, ["user:delete"]);
      expect(unknown.code).toBe(1);
      expect(unknown.stderr).toContain("Unknown command: user:delete");
      expect(await puka(directory, ["user:create"])).toMatchObject({
        code: 1,
        stderr: "Usage: puka user:create <username> [--admin]\n",
      });
      expect(await puka(directory, ["storage:migrate"])).toMatchObject({
        code: 1,
        stderr: "S3_BUCKET is not set: there is no bucket to migrate to\n",
      });
      expect(
        await puka(directory, ["storage:migrate"], {
          env: { S3_BUCKET: "gallery" },
        }),
      ).toMatchObject({
        code: 1,
        stderr: "S3_BUCKET needs S3_ACCESS_KEY_ID and S3_SECRET_ACCESS_KEY\n",
      });
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });
});
