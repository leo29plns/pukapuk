import { readFileSync } from "node:fs";

import { expect, test } from "@playwright/test";

interface Story {
  id: string;
  title: string;
  layout: { width: number; height: number; padding: number };
  variants: { id: string; title: string }[];
}

/** What `histoire build` writes about the stories. */
const { stories } = JSON.parse(
  readFileSync(
    new URL(
      "../../../packages/ui/.histoire/dist/histoire.json",
      import.meta.url,
    ),
    "utf8",
  ),
) as { stories: Story[] };

for (const { id: storyId, title: story, layout, variants } of stories) {
  for (const { id: variantId, title: variant } of variants) {
    for (const colorScheme of ["light", "dark"] as const) {
      const name = `${story} ${variant} ${colorScheme}`;
      test(name, async ({ page }) => {
        const { width, height, padding } = layout;
        await page.setViewportSize({ width, height });
        await page.emulateMedia({ colorScheme });
        await page.goto(
          `/__sandbox.html?${new URLSearchParams({ storyId, variantId })}`,
        );
        await page.addStyleTag({ content: `body { padding: ${padding}px }` });
        await page.waitForLoadState("networkidle");
        await expect(page).toHaveScreenshot(
          `${name.toLowerCase().replaceAll(" ", "-")}.png`,
        );
      });
    }
  }
}
