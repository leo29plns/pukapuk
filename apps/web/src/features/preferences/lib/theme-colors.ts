import type { Mode, Theme } from "@pukapuk/contract/preferences";

/** Page background of each theme, for the browser interface around the page. */
export const themeColors: Record<Theme, { light: string; dark: string }> = {
  ios: { light: "#fdfbf8", dark: "#12100f" },
};

/** Returns the `theme-color` to announce when the system uses a color scheme. */
export function themeColor(
  theme: Theme,
  mode: Mode,
  systemScheme: "light" | "dark",
): string {
  return themeColors[theme][mode === "system" ? systemScheme : mode];
}
