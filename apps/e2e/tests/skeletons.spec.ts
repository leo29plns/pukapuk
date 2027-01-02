import { expect, test } from "./fixtures.js";
import { albumId, albumPath, appUrl } from "./helpers.js";

test("lights the place of a photo until it is loaded", async ({ page }) => {
  let release = (): void => undefined;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/thumbnail", async (route) => {
    await held;
    await route.continue();
  });
  await page.goto(appUrl(albumPath(albumId())), {
    waitUntil: "domcontentloaded",
  });
  const lights = () =>
    page
      .locator("[data-media-tile] img")
      .first()
      .evaluate((image) => image.getAnimations().length);
  await expect.poll(lights).toBe(1);
  release();
  await expect.poll(lights).toBe(0);
});
