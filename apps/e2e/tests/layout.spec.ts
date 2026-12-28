import { expect, type Locator, type Page, test } from "./fixtures.js";
import {
  accountPath,
  albumEditPath,
  albumId,
  albumTitle,
  appUrl,
  chooseInAlbumMenu,
  favoritesPath,
  openAlbum,
  username,
} from "./helpers.js";

async function expectInViewport(page: Page, locator: Locator): Promise<void> {
  await expect(locator).toBeVisible();
  await locator.evaluate((element) =>
    Promise.all(element.getAnimations().map(({ finished }) => finished)),
  );
  const box = await locator.boundingBox();
  const viewport = page.viewportSize();
  if (box === null || viewport === null) {
    throw new Error("The element has no box");
  }
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
  expect(box.y + box.height).toBeLessThanOrEqual(viewport.height);
}

test("keeps menus and sheets inside the screen", async ({ page }) => {
  await page.goto(appUrl("/"));
  await page
    .getByRole("button", { name: `Menu du compte ${username()}` })
    .click();
  await expectInViewport(page, page.locator("#account-menu"));
  await page.keyboard.press("Escape");
  await page.getByRole("link", { name: "Nouvel album" }).click();
  await expectInViewport(page, page.getByRole("dialog"));

  await openAlbum(page);
  await page
    .getByRole("button", { name: `Gérer l’album ${albumTitle()}` })
    .click();
  await expectInViewport(page, page.locator("#album-menu"));
  await page.keyboard.press("Escape");
  await chooseInAlbumMenu(page, albumTitle(), "QR code");
  await expectInViewport(page, page.getByRole("dialog"));
});

test("closes a menu without opening what lies under the tap", async ({
  page,
}) => {
  await page.goto(appUrl("/"));
  const menu = page.locator("#account-menu");
  await page
    .getByRole("button", { name: `Menu du compte ${username()}` })
    .click();
  await expect(menu).toBeVisible();
  const card = await page
    .getByRole("main")
    .getByRole("link", { name: /Favoris/ })
    .boundingBox();
  if (card === null) {
    throw new Error("The favorites have no box");
  }
  await page.mouse.click(card.x + 8, card.y + card.height - 8);
  await expect(menu).toBeHidden();
  await expect(page).toHaveURL(appUrl("/"));
});

test("never scrolls sideways, even on a small phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  for (const path of [
    "/",
    favoritesPath(),
    `/albums/${albumId()}`,
    albumEditPath(albumId()),
    "/albums/new",
    accountPath(),
  ]) {
    await page.goto(appUrl(path));
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});

test("gives every control a target of at least 44 pixels", async ({ page }) => {
  await openAlbum(page);
  const albumUrl = page.url();
  const photo = page
    .locator('[data-media-tile] a:not([href*="reels"])')
    .first();
  const photoPath = (await photo.getAttribute("href")) ?? "";
  for (const url of [appUrl("/"), albumUrl, appUrl(photoPath)]) {
    await page.goto(url);
    const small = await page
      .locator("button:visible, a:visible:not(.skip-link)")
      .evaluateAll((elements) =>
        elements
          .filter((element) => {
            const box = element.getBoundingClientRect();
            return Math.min(box.width, box.height) < 43.5;
          })
          .map((element) => element.outerHTML.slice(0, 120)),
      );
    expect(small, url).toEqual([]);
  }
});

test("reads the layer order from the first stylesheet", async ({ page }) => {
  await page.goto(appUrl("/"));
  const first = await page
    .locator('link[rel="stylesheet"]')
    .first()
    .getAttribute("href");
  const response = await page.request.get(appUrl(first ?? ""));
  const css = await response.text();
  expect(css).toMatch(
    /@layer vendor,\s*reset,\s*tokens,\s*base,\s*layout,\s*ui,\s*components/,
  );
  expect(css).toContain("@view-transition");
  expect(response.headers()["cache-control"]).toContain("immutable");
});
