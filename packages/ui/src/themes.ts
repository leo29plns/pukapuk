/**
 * Page background of each theme, for the browser interface around the page. It
 * repeats `--color-background`, which HTML cannot read.
 */
const pageColors = {
  ios: { light: "oklch(98.9% 0.005 78.3)", dark: "oklch(17.5% 0.004 48.5)" },
};

/** Themes that have a file in `styles/themes`. */
export type Theme = keyof typeof pageColors;
/** `system` follows the device. */
export type Mode = "system" | "light" | "dark";

/** Returns the `theme-color` to announce when the system uses a color scheme. */
export function themeColor(
  theme: Theme,
  mode: Mode,
  systemScheme: "light" | "dark",
): string {
  return pageColors[theme][mode === "system" ? systemScheme : mode];
}
