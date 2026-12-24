import AxeBuilder from "@axe-core/playwright";

import { expect, type Page, test } from "./fixtures.js";
import { albumId, albumTitle, appUrl, openAlbum } from "./helpers.js";

async function expectNoViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(results.violations).toEqual([]);
}

test("audits the album index and the new album sheet", async ({ page }) => {
  await page.goto(appUrl("/"));
  await expectNoViolations(page);
  await page.getByRole("button", { name: "Nouvel album", exact: true }).click();
  await expect(page.locator("#new-album-popover")).toBeVisible();
  await expectNoViolations(page);
});

test("audits the mosaic and the album sheets", async ({ page }) => {
  await openAlbum(page);
  await expectNoViolations(page);

  const menu = page.getByRole("button", {
    name: `Gérer l’album ${albumTitle()}`,
  });
  const menuPanel = page.locator(`#album-actions-${albumId()}`);
  await menu.click();
  await menuPanel.getByRole("link", { name: "Renommer" }).click();
  const rename = page.getByRole("dialog", { name: "Renommer l’album" });
  await expect(rename).toBeVisible();
  await expectNoViolations(page);
  await rename.getByRole("button", { name: "Fermer" }).click();

  await menu.click();
  await menuPanel.getByRole("link", { name: "Supprimer l’album" }).click();
  const remove = page.getByRole("dialog", {
    name: `Supprimer « ${albumTitle()} » ?`,
  });
  await expect(remove).toBeVisible();
  await expectNoViolations(page);
  await remove.getByRole("button", { name: "Annuler" }).click();

  await page
    .getByRole("button", { name: `QR code de l’album ${albumTitle()}` })
    .click();
  const qr = page.getByRole("dialog", {
    name: `QR code de l’album ${albumTitle()}`,
  });
  await expect(qr).toBeVisible();
  await expectNoViolations(page);
});

test("audits the photo viewer and the reels", async ({ page }) => {
  await openAlbum(page);
  await page.locator("[data-media-open]").first().click();
  await expect(page.locator("gallery-viewer")).toBeVisible();
  await expectNoViolations(page);

  await openAlbum(page);
  await page.locator('a[href*="/reels/"]').first().click();
  await expect(page.locator("reels-viewer")).toBeVisible();
  await expectNoViolations(page);
});
