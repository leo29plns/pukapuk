import { readdirSync, readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { type Theme, themeColor } from "../src/themes";

const styles = new URL("../src/styles/", import.meta.url);
const read = (path: string): string =>
  readFileSync(new URL(path, styles), "utf8");
const themes = readdirSync(new URL("themes/", styles)).map(
  (file) => file.replace(".css", "") as Theme,
);
const needed = new Set(
  [...read("tokens.css").matchAll(/var\((--theme-[\w-]+)/g)].map(
    ([, name]) => name ?? "",
  ),
);

/** Returns what a theme gives, by name. */
function given(theme: Theme): Map<string, string> {
  return new Map(
    [
      ...read(`themes/${theme}.css`).matchAll(/(--theme-[\w-]+):\s*([^;]+);/g),
    ].map(([, name = "", value = ""]) => [name, value]),
  );
}

describe.each(themes)("theme %s", (theme) => {
  it("gives every value that the tokens need", () => {
    const names = given(theme);
    expect([...needed].filter((name) => !names.has(name))).toEqual([]);
  });

  it("announces its own page background to the browser", () => {
    expect(themeColor(theme, "light", "dark")).toBe(
      given(theme).get("--theme-neutral-50"),
    );
    expect(themeColor(theme, "system", "dark")).toBe(
      given(theme).get("--theme-neutral-1000"),
    );
  });
});

describe("components", () => {
  it("only read tokens, never the palette of a theme", () => {
    const components = new URL("../src/components/", import.meta.url);
    const files = readdirSync(components, {
      recursive: true,
      encoding: "utf8",
    });
    const sheets = files.filter((file) => file.endsWith(".css"));
    expect(sheets.length).toBeGreaterThan(0);
    for (const sheet of sheets) {
      expect(
        readFileSync(new URL(sheet, components), "utf8"),
        sheet,
      ).not.toMatch(/--theme-|#[0-9a-f]{3,8}\b|\b(rgb|oklch)\(/i);
    }
  });
});
