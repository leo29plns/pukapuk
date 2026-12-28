import { describe, expect, it } from "vitest";

import {
  currentInternalPath,
  internalNext,
  loginErrorPath,
} from "../../src/shared/lib/navigation.js";

describe("internal navigation", () => {
  it("accepts only internal paths", () => {
    expect(
      internalNext("/albums/00000000-0000-4000-8000-000000000010?media=1"),
    ).toBe("/albums/00000000-0000-4000-8000-000000000010?media=1");
    for (const value of [
      "https://attacker.example",
      "//attacker.example",
      "/\\attacker.example",
      "albums/00000000-0000-4000-8000-000000000010",
      "/albums/\n",
      null,
    ]) {
      expect(internalNext(value, "/login")).toBe("/login");
    }
  });

  it("keeps the current path and query for the login return", () => {
    expect(
      currentInternalPath(
        new URL(
          "https://gallery.test/albums/00000000-0000-4000-8000-000000000010?x=1",
        ),
      ),
    ).toBe("/albums/00000000-0000-4000-8000-000000000010?x=1");
  });

  it("builds a login error without an open redirect", () => {
    const path = loginErrorPath("https://attacker.example", "credentials");
    const url = new URL(path, "https://gallery.test");
    expect(url.pathname).toBe("/login");
    expect(url.searchParams.get("error")).toBe("credentials");
    expect(url.searchParams.get("next")).toBe("/");
  });
});
