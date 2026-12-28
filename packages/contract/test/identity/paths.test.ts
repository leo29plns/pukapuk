import { describe, expect, it } from "vitest";

import { loginPath } from "../../src/identity/index.js";

const albumId = "00000000-0000-4000-8000-000000000010";

describe("login path", () => {
  it("encodes the page to return to", () => {
    expect(loginPath(`/albums/${albumId}`)).toBe(
      `/login?next=%2Falbums%2F${albumId}`,
    );
  });

  it("refuses to return to another site", () => {
    expect(() => loginPath("https://example.com")).toThrow(
      "The next path must be internal",
    );
  });
});
