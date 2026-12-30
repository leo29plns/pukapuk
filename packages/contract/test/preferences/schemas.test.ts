import { describe, expect, it } from "vitest";

import {
  languageChoices,
  modeSchema,
  modes,
  preferencesSchema,
  themeSchema,
  themes,
} from "../../src/preferences/index.js";

describe("preference schemas", () => {
  it("exposes the supported theme and mode lists", () => {
    expect(themes).toEqual(["ios"]);
    expect(modes).toEqual(["system", "light", "dark"]);
    expect(languageChoices).toEqual(["system", "en", "fr"]);
    expect(themeSchema.parse("ios")).toBe("ios");
    expect(modeSchema.parse("system")).toBe("system");
  });

  it("validates complete preferences and rejects unknown values", () => {
    expect(preferencesSchema.parse({ theme: "ios", mode: "dark" })).toEqual({
      theme: "ios",
      mode: "dark",
      language: "system",
    });
    expect(
      preferencesSchema.safeParse({ theme: "other", mode: "dark" }).success,
    ).toBe(false);
    expect(
      preferencesSchema.safeParse({ theme: "ios", mode: "auto" }).success,
    ).toBe(false);
  });
});
