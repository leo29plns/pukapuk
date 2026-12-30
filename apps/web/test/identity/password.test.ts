import type { APIContext } from "astro";
import { afterEach, describe, expect, it, vi } from "vitest";

import { POST } from "../../src/pages/password.js";

const submit = async (
  answer: Response,
  newPassword = "a-better-secret",
): Promise<{ response: Response; fetchMock: ReturnType<typeof vi.fn> }> => {
  const fetchMock = vi.fn(async () => answer);
  vi.stubGlobal("fetch", fetchMock);
  const request = new Request("https://gallery.test/password", {
    method: "POST",
    headers: { cookie: "session=old" },
    body: new URLSearchParams({
      currentPassword: "correct-horse",
      newPassword,
    }),
  });
  return {
    response: await POST({ request } as APIContext),
    fetchMock,
  };
};

describe("password form endpoint", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("changes the password and keeps the browser signed in", async () => {
    const { response } = await submit(
      new Response(null, {
        status: 204,
        headers: { "set-cookie": "session=new; HttpOnly" },
      }),
    );
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe("/account?changed=password");
    expect(response.headers.get("set-cookie")).toBe("session=new; HttpOnly");
  });

  it.each([
    [403, "password"],
    [429, "throttle"],
    [500, "unavailable"],
  ])("explains a %i answer", async (status, error) => {
    const { response } = await submit(new Response(null, { status }));
    expect(response.headers.get("location")).toBe(`/account?error=${error}`);
  });

  it("refuses a short password without calling the API", async () => {
    const { response, fetchMock } = await submit(new Response(), "short");
    expect(response.headers.get("location")).toBe("/account?error=length");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
