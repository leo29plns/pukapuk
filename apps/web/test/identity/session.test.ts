import type { APIContext } from "astro";
import { afterEach, describe, expect, it, vi } from "vitest";

import { POST } from "../../src/pages/session.js";

const post = (request: Request): Promise<Response> =>
  Promise.resolve(POST({ request } as APIContext));

const formRequest = (fields: Record<string, string>): Request => {
  const body = new URLSearchParams(fields);
  return new Request("https://gallery.test/session", {
    method: "POST",
    headers: {
      "content-type": "application/x-www-form-urlencoded",
      cookie: "session=old",
    },
    body,
  });
};

describe("native session endpoint", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("logs in without JavaScript and forwards the session cookie", async () => {
    const fetchMock = vi.fn<typeof fetch>(
      async () =>
        new Response(JSON.stringify({ id: "user" }), {
          status: 200,
          headers: { "set-cookie": "session=new; HttpOnly" },
        }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const response = await post(
      formRequest({
        action: "login",
        username: "alice",
        password: "correct-horse",
        next: "/albums/00000000-0000-4000-8000-000000000010",
      }),
    );

    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe(
      "/albums/00000000-0000-4000-8000-000000000010",
    );
    expect(response.headers.get("set-cookie")).toBe("session=new; HttpOnly");
    const [, init] = fetchMock.mock.calls[0] ?? [];
    expect(new Headers(init?.headers).get("cookie")).toBe("session=old");
    expect(JSON.parse(String(init?.body))).toEqual({
      username: "alice",
      password: "correct-horse",
    });
  });

  it("rejects an external next path", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json(
          { id: "user" },
          {
            status: 200,
            headers: { "set-cookie": "session=new" },
          },
        ),
      ),
    );
    const response = await post(
      formRequest({
        action: "login",
        username: "alice",
        password: "correct-horse",
        next: "https://attacker.example",
      }),
    );
    expect(response.headers.get("location")).toBe("/");
  });

  it("returns credential and throttling errors to the native form", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(null, { status: 401 })),
    );
    const response = await post(
      formRequest({
        action: "login",
        username: "alice",
        password: "wrong",
        next: "/albums/00000000-0000-4000-8000-000000000010",
      }),
    );
    const location = new URL(
      response.headers.get("location") ?? "",
      "https://gallery.test",
    );
    expect(location.pathname).toBe("/login");
    expect(location.searchParams.get("error")).toBe("credentials");
    expect(location.searchParams.get("next")).toBe(
      "/albums/00000000-0000-4000-8000-000000000010",
    );
  });

  it("reports an unavailable API to the native form", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("API unavailable");
      }),
    );
    const response = await post(
      formRequest({
        action: "login",
        username: "alice",
        password: "correct-horse",
        next: "/albums/00000000-0000-4000-8000-000000000010",
      }),
    );
    const location = new URL(
      response.headers.get("location") ?? "",
      "https://gallery.test",
    );
    expect(location.searchParams.get("error")).toBe("unavailable");
    expect(location.searchParams.get("next")).toBe(
      "/albums/00000000-0000-4000-8000-000000000010",
    );
  });

  it("logs out through the API and forwards cookie removal", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(null, {
            status: 204,
            headers: { "set-cookie": "session=; Max-Age=0" },
          }),
      ),
    );
    const response = await post(
      formRequest({ action: "logout", next: "/login" }),
    );
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe("/login");
    expect(response.headers.get("set-cookie")).toBe("session=; Max-Age=0");
  });
});
