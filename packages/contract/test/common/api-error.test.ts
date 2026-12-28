import { describe, expect, it } from "vitest";

import { apiErrorSchema } from "../../src/common/index.js";

describe("API errors", () => {
  it("accepts only an error status with a message", () => {
    expect(
      apiErrorSchema.parse({
        statusCode: 404,
        message: "Album not found",
        error: "Not Found",
      }),
    ).toMatchObject({ statusCode: 404 });
    expect(
      apiErrorSchema.safeParse({ statusCode: 200, message: "", error: "" })
        .success,
    ).toBe(false);
  });
});
