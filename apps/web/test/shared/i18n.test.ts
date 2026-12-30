import { describe, expect, it } from "vitest";

import { negotiateLocale } from "../../src/shared/lib/i18n";

describe("locale of a page", () => {
  it.each([
    ["fr-CA,fr;q=0.9,en;q=0.8", "fr-CA"],
    ["de-DE,de;q=0.9,en-GB;q=0.8,fr;q=0.7", "en-GB"],
    ["en;q=0.5, fr;q=0.9", "fr"],
    ["fr;q=0, en", "en"],
    ["de, *;q=0.5", "en-GB"],
    ["not a language, fr", "fr"],
    ["", "en-GB"],
    [null, "en-GB"],
  ])("follows the order of the browser: %s", (header, locale) => {
    expect(negotiateLocale("system", header)).toBe(locale);
  });

  it("lets the choice win, with the region of the browser if it has one", () => {
    expect(negotiateLocale("en", "fr-FR,fr;q=0.9,en-GB;q=0.8")).toBe("en-GB");
    expect(negotiateLocale("en", "fr-FR")).toBe("en-GB");
    expect(negotiateLocale("fr", "en-US,en;q=0.9")).toBe("fr");
  });
});
