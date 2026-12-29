import { PassThrough } from "node:stream";

import { describe, expect, it } from "vitest";

import { readPassword } from "../../src/cli/read-password.js";

function terminal(...answers: string[]) {
  const input = Object.assign(new PassThrough(), { isTTY: true });
  const output = new PassThrough({ encoding: "utf8" });
  let shown = "";
  output.on("data", (chunk: string) => {
    shown += chunk;
    if (chunk.endsWith(": ")) {
      input.write(answers.shift() ?? "");
    }
  });
  return { streams: { input, output }, shown: () => shown };
}

describe("readPassword", () => {
  it("asks twice and never shows the password", async () => {
    const { streams, shown } = terminal("sésame 1\r", "sésame 1\r");
    expect(await readPassword(streams)).toBe("sésame 1");
    expect(shown()).toBe("Password: \nRepeat the password: \n");
  });

  it("refuses two different passwords", async () => {
    const { streams } = terminal("first\r", "second\r");
    await expect(readPassword(streams)).rejects.toThrow("different");
  });

  it("stops on Ctrl+C", async () => {
    const { streams } = terminal("half\u0003");
    await expect(readPassword(streams)).rejects.toThrow("No password given");
  });

  it("takes the first line of a piped input, without waiting for its end", async () => {
    const input = new PassThrough();
    input.write("from a pipe\nignored\n");
    expect(await readPassword({ input, output: new PassThrough() })).toBe(
      "from a pipe",
    );
  });
});
