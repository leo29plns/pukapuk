import type { User } from "@pukapuk/contract/identity";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  createTestApplication,
  type TestApplication,
} from "../helpers/test-application.js";

const password = "test-password";

describe("accounts managed by an administrator", () => {
  let application: TestApplication;
  let admin: User;
  let bob: User;

  const send = (
    method: string,
    path: string,
    cookie: string,
    body?: unknown,
  ): Promise<Response> =>
    fetch(`${application.baseUrl}/api/${path}`, {
      method,
      headers: {
        cookie,
        origin: application.baseUrl,
        ...(body === undefined ? {} : { "content-type": "application/json" }),
      },
      body: body === undefined ? null : JSON.stringify(body),
    });
  const login = (username: string, secret = password): Promise<Response> =>
    send("POST", "auth/login", "", { username, password: secret });
  const signIn = async (username: string): Promise<string> =>
    (await login(username)).headers.getSetCookie()[0]?.split(";")[0] ?? "";

  beforeEach(async () => {
    application = await createTestApplication();
    admin = await application.users.createUser("alice", password, true);
    bob = await application.users.createUser("bob", password);
  });

  afterEach(async () => {
    await application.app.close();
  });

  it("refuses everyone else", async () => {
    const calls = [
      ["GET", "users"],
      ["POST", "users", { username: "eve", password }],
      ["PUT", `users/${admin.id}/password`, { newPassword: password }],
      ["DELETE", `users/${admin.id}`],
    ] as const;
    const cookie = await signIn("bob");
    for (const [method, path, body] of calls) {
      expect((await send(method, path, cookie, body)).status).toBe(403);
      expect((await send(method, path, "", body)).status).toBe(401);
    }
    expect((await login("eve")).status).toBe(401);
    expect((await login("alice")).status).toBe(200);
  });

  it("lists and creates accounts, without their password", async () => {
    const cookie = await signIn("alice");
    const created = await send("POST", "users", cookie, {
      username: "Chloé",
      password,
    });
    expect(created.status).toBe(201);
    expect(await created.json()).toMatchObject({
      username: "Chloé",
      isAdmin: false,
    });
    expect((await login("Chloé")).status).toBe(200);

    const list = (await (await send("GET", "users", cookie)).json()) as User[];
    expect(list.map(({ username }) => username)).toEqual([
      "alice",
      "bob",
      "Chloé",
    ]);
    expect(Object.keys(list[0] ?? {}).sort()).toEqual([
      "createdAt",
      "id",
      "isAdmin",
      "username",
    ]);

    const create = (username: string, secret: string) =>
      send("POST", "users", cookie, { username, password: secret });
    expect((await create("bob", password)).status).toBe(409);
    expect((await create("dan", "short")).status).toBe(400);
    expect((await create("d n", password)).status).toBe(400);
  });

  it("replaces a password and signs the account out", async () => {
    const cookie = await signIn("alice");
    const phone = await signIn("bob");
    const reset = (id: string, newPassword: string) =>
      send("PUT", `users/${id}/password`, cookie, { newPassword });

    expect((await reset(bob.id, "short")).status).toBe(400);
    expect((await reset(bob.id, "a-better-secret")).status).toBe(204);
    expect((await send("GET", "auth/me", phone)).status).toBe(401);
    expect((await login("bob")).status).toBe(401);
    expect((await login("bob", "a-better-secret")).status).toBe(200);
  });

  it("deletes an account with its sessions", async () => {
    const cookie = await signIn("alice");
    const phone = await signIn("bob");
    const path = `users/${bob.id}`;
    expect((await send("DELETE", path, cookie)).status).toBe(204);
    expect((await send("GET", "auth/me", phone)).status).toBe(401);
    expect((await login("bob")).status).toBe(401);
    expect((await send("DELETE", path, cookie)).status).toBe(404);
  });

  it("does not let administrators lock themselves out", async () => {
    const cookie = await signIn("alice");
    const own = `users/${admin.id}`;
    const newPassword = "a-better-secret";
    expect((await send("DELETE", own, cookie)).status).toBe(403);
    expect(
      (await send("PUT", `${own}/password`, cookie, { newPassword })).status,
    ).toBe(403);
    expect((await login("alice")).status).toBe(200);
  });
});
