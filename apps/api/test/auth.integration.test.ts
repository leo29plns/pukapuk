import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  createTestApplication,
  type TestApplication,
} from "./helpers/test-application.js";

const password = "correct-horse";

const login = (
  application: TestApplication,
  username: string,
  secret: string,
  origin = application.baseUrl,
): Promise<Response> =>
  fetch(`${application.baseUrl}/api/auth/login`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin,
    },
    body: JSON.stringify({ username, password: secret }),
  });

const cookieOf = (response: Response): string => {
  const cookie = response.headers.get("set-cookie")?.split(";")[0];
  if (cookie === undefined) {
    throw new Error("The login response did not set a session cookie");
  }
  return cookie;
};

describe("authentication HTTP integration", () => {
  let application: TestApplication;

  beforeEach(async () => {
    application = await createTestApplication();
    await application.users.createUser("alice", password);
  });

  afterEach(async () => {
    await application?.app.close();
  });

  it("serves public health and protects the current user route", async () => {
    const health = await fetch(`${application.baseUrl}/api/health`);
    expect(health.status).toBe(200);
    expect(await health.json()).toMatchObject({
      details: { database: { status: "up" }, storage: {} },
    });

    const me = await fetch(`${application.baseUrl}/api/auth/me`);
    expect(me.status).toBe(401);
  });

  it("validates login input and rejects a wrong password", async () => {
    const invalid = await fetch(`${application.baseUrl}/api/auth/login`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: application.baseUrl,
      },
      body: JSON.stringify({ username: "alice", password: "" }),
    });
    expect(invalid.status).toBe(400);

    expect((await login(application, "alice", "wrong")).status).toBe(401);
  });

  it("creates a persistent cookie session and logs out", async () => {
    const response = await login(application, "alice", password);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ username: "alice" });
    const setCookie = response.headers.get("set-cookie");
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("SameSite=Lax");
    expect(setCookie).not.toContain("Secure");
    const cookie = cookieOf(response);

    const me = await fetch(`${application.baseUrl}/api/auth/me`, {
      headers: { cookie },
    });
    expect(me.status).toBe(200);
    expect(await me.json()).toMatchObject({ username: "alice" });

    const logout = await fetch(`${application.baseUrl}/api/auth/logout`, {
      method: "POST",
      headers: { cookie, origin: application.baseUrl },
    });
    expect(logout.status).toBe(204);

    const afterLogout = await fetch(`${application.baseUrl}/api/auth/me`, {
      headers: { cookie },
    });
    expect(afterLogout.status).toBe(401);
  });

  it("sends the browser protections and trusts the browser's own verdict", async () => {
    const page = await fetch(`${application.baseUrl}/api/health`);
    expect(page.headers.get("content-security-policy")).toContain(
      "script-src 'self';",
    );
    expect(page.headers.get("x-content-type-options")).toBe("nosniff");
    expect(page.headers.get("referrer-policy")).toBe("same-origin");

    const forged = await fetch(`${application.baseUrl}/api/auth/login`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "sec-fetch-site": "cross-site",
      },
      body: JSON.stringify({ username: "alice", password }),
    });
    expect(forged.status).toBe(403);
  });

  it("rejects a cross-origin login", async () => {
    const response = await login(
      application,
      "alice",
      password,
      "https://attacker.example",
    );
    expect(response.status).toBe(403);
  });

  it("does not trust a forwarded host supplied by a client", async () => {
    const response = await fetch(`${application.baseUrl}/api/auth/login`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "https://attacker.example",
        "x-forwarded-host": "attacker.example",
        "x-forwarded-proto": "https",
      },
      body: JSON.stringify({ username: "alice", password }),
    });
    expect(response.status).toBe(403);
  });

  it("limits repeated login attempts", async () => {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      expect((await login(application, "alice", "wrong")).status).toBe(401);
    }
    expect((await login(application, "alice", "wrong")).status).toBe(429);
    expect((await login(application, " Alice ", "wrong")).status).toBe(429);
    // Someone mistyping their password does not lock the others out.
    expect((await login(application, "bob", "wrong")).status).toBe(401);
  });
});
