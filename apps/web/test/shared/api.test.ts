import { apiAuthMePath, userSchema } from "@pukapuk/contract/identity";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { currentUser } from "../../src/features/identity/api/session.js";
import { ApiRequestError } from "../../src/shared/api/client.js";
import { apiData } from "../../src/shared/api/server-client.js";
import { user } from "../helpers/fixtures.js";

describe("SSR API client", () => {
  const previousOrigin = process.env.API_ORIGIN;
  const previousPort = process.env.PORT;

  beforeEach(() => {
    process.env.API_ORIGIN = "http://api.test";
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    if (previousOrigin === undefined) {
      delete process.env.API_ORIGIN;
    } else {
      process.env.API_ORIGIN = previousOrigin;
    }
    if (previousPort === undefined) {
      delete process.env.PORT;
    } else {
      process.env.PORT = previousPort;
    }
  });

  it("forwards the session cookie and validates response data", async () => {
    const fetchMock = vi.fn<typeof fetch>(async () =>
      Response.json(user, { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const request = new Request("https://gallery.test/", {
      headers: { cookie: "session=secret" },
    });

    await expect(
      apiData(request, apiAuthMePath(), userSchema),
    ).resolves.toEqual(user);
    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(String(url)).toBe("http://api.test/api/auth/me");
    expect(new Headers(init?.headers).get("cookie")).toBe("session=secret");
  });

  it("derives the SSR origin from PORT when API_ORIGIN is absent", async () => {
    delete process.env.API_ORIGIN;
    process.env.PORT = "4100";
    const fetchMock = vi.fn<typeof fetch>(async () =>
      Response.json(user, { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await currentUser(new Request("https://gallery.test/"));

    expect(String(fetchMock.mock.calls[0]?.[0])).toBe(
      "http://127.0.0.1:4100/api/auth/me",
    );
  });

  it("maps an unauthenticated response to null", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(null, { status: 401 })),
    );
    await expect(
      currentUser(new Request("https://gallery.test/")),
    ).resolves.toBeNull();
  });

  it("exposes API failures to page error states", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(null, { status: 503 })),
    );
    const promise = currentUser(new Request("https://gallery.test/"));
    await expect(promise).rejects.toMatchObject({
      name: "ApiRequestError",
      status: 503,
    });
    await expect(promise).rejects.toBeInstanceOf(ApiRequestError);
  });
});
