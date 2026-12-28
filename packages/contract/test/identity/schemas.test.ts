import { describe, expect, it } from "vitest";

import { loginInputSchema, userSchema } from "../../src/identity/index.js";

describe("authentication schemas", () => {
  it("accepts a user and login input", () => {
    expect(
      userSchema.parse({
        id: "00000000-0000-4000-8000-000000000001",
        username: "Alice",
        createdAt: "2026-01-02T03:04:05.000Z",
        isAdmin: false,
      }),
    ).toMatchObject({ username: "Alice" });
    expect(
      loginInputSchema.parse({ username: "Alice", password: "secret" }),
    ).toEqual({ username: "Alice", password: "secret" });
  });

  it("rejects invalid usernames and empty passwords", () => {
    expect(
      loginInputSchema.safeParse({ username: "not valid", password: "secret" })
        .success,
    ).toBe(false);
    expect(
      loginInputSchema.safeParse({ username: "Alice", password: "" }).success,
    ).toBe(false);
    expect(userSchema.safeParse({ id: "not-a-uuid" }).success).toBe(false);
  });
});
