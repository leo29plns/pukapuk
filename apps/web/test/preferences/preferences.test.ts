import type { APIContext } from "astro";
import { describe, expect, it } from "vitest";

import {
  DEFAULT_PREFERENCES,
  PREFERENCES_COOKIE,
  preferencesSetCookie,
  readPreferences,
  serializePreferences,
} from "../../src/features/preferences/api/preferences.js";
import { POST } from "../../src/pages/preferences.js";

const post = (request: Request): Promise<Response> =>
  Promise.resolve(POST({ request } as APIContext));

const request = (fields: Record<string, string>, accept?: string): Request =>
  new Request("https://gallery.test/preferences", {
    method: "POST",
    headers: {
      "content-type": "application/x-www-form-urlencoded",
      ...(accept === undefined ? {} : { accept }),
    },
    body: new URLSearchParams(fields),
  });

describe("theme and mode preferences", () => {
  it("reads a valid SSR cookie and falls back safely", () => {
    expect(readPreferences(null)).toEqual(DEFAULT_PREFERENCES);
    expect(readPreferences(`${PREFERENCES_COOKIE}=ios.dark`)).toEqual({
      theme: "ios",
      mode: "dark",
      language: "system",
    });
    expect(readPreferences(`${PREFERENCES_COOKIE}=ios.dark.fr`).language).toBe(
      "fr",
    );
    expect(readPreferences(`${PREFERENCES_COOKIE}=unknown.dark`)).toEqual(
      DEFAULT_PREFERENCES,
    );
    const preferences = {
      theme: "ios",
      mode: "light",
      language: "en",
    } as const;
    expect(serializePreferences(preferences)).toBe("ios.light.en");
    expect(preferencesSetCookie(preferences, true)).toContain("; Secure");
  });

  it("stores native form preferences and returns to an internal path", async () => {
    const response = await post(
      request({
        theme: "ios",
        mode: "dark",
        language: "fr",
        next: "/albums/00000000-0000-4000-8000-000000000010",
      }),
    );
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe(
      "/albums/00000000-0000-4000-8000-000000000010",
    );
    expect(response.headers.get("set-cookie")).toContain(
      `${PREFERENCES_COOKIE}=ios.dark.fr`,
    );
    expect(response.headers.get("set-cookie")).toContain("; Secure");
  });

  it("supports the enhanced request without a navigation", async () => {
    const response = await post(
      request({ theme: "ios", mode: "light", next: "/" }, "application/json"),
    );
    expect(response.status).toBe(204);
    expect(response.headers.get("location")).toBeNull();
    expect(response.headers.get("set-cookie")).toContain(
      `${PREFERENCES_COOKIE}=ios.light.system`,
    );
  });

  it("rejects invalid values and external return paths", async () => {
    const invalid = await post(
      request(
        { theme: "unknown", mode: "dark", next: "/" },
        "application/json",
      ),
    );
    expect(invalid.status).toBe(400);
    const external = await post(
      request({
        theme: "ios",
        mode: "dark",
        next: "https://attacker.example",
      }),
    );
    expect(external.headers.get("location")).toBe("/");
  });
});
