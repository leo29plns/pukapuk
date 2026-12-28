import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
  createTestApplication,
  type TestApplication,
} from "../helpers/test-application.js";

describe("SQLite session persistence", () => {
  it("accepts the same session cookie after an application restart", async () => {
    const directory = await mkdtemp(join(tmpdir(), "pukapuk-session-"));
    const filename = join(directory, "gallery.sqlite");
    let first: TestApplication | undefined;
    let second: TestApplication | undefined;

    try {
      first = await createTestApplication(filename);
      await first.users.createUser("alice", "correct-horse");
      const login = await fetch(`${first.baseUrl}/api/auth/login`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: first.baseUrl,
        },
        body: JSON.stringify({
          username: "alice",
          password: "correct-horse",
        }),
      });
      expect(login.status).toBe(200);
      const cookie = login.headers.get("set-cookie")?.split(";")[0];
      expect(cookie).toBeDefined();
      await first.app.close();
      first = undefined;

      second = await createTestApplication(filename);
      const me = await fetch(`${second.baseUrl}/api/auth/me`, {
        headers: { cookie: cookie ?? "" },
      });
      expect(me.status).toBe(200);
      expect(await me.json()).toMatchObject({ username: "alice" });
    } finally {
      await first?.app.close();
      await second?.app.close();
      await rm(directory, { recursive: true, force: true });
    }
  });
});
