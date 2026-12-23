import { apiAuthMePath, userSchema } from "@pukapuk/shared";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { currentUser } from "../src/features/identity/api/session.js";
import { ApiRequestError, apiData } from "../src/shared/api/client.js";
import { user } from "./fixtures.js";

describe("SSR API client", () => {
  const previousOrigin = process.env.API_ORIGIN;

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
