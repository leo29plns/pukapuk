import { expect, test } from "./fixtures.js";
import {
  accountPath,
  albumEditPath,
  albumId,
  albumTitle,
  appUrl,
  chooseInAlbumMenu,
  expectNoViolations,
  openAlbum,
  username,
} from "./helpers.js";

for (const colorScheme of ["light", "dark"] as const) {
  test.describe(`${colorScheme} mode`, () => {
    test.use({ colorScheme });

    test("audits the album list, its sheet and the account menu", async ({
      page,
    }) => {
      await page.goto(appUrl("/"));
      await expectNoViolations(page);
      await page.getByRole("link", { name: "Nouvel album" }).click();
      const sheet = page.getByRole("dialog", { name: "Nouvel album" });
      await expect(sheet).toBeVisible();
      await expectNoViolations(page);
      await sheet.getByRole("button", { name: "Fermer" }).click();
      await page
        .getByRole("button", { name: `Menu du compte ${username()}` })
        .click();
      await expect(page.locator("#account-menu")).toBeVisible();
      await expectNoViolations(page);
      await page.goto(appUrl(`${accountPath()}?changed=password`));
      await expectNoViolations(page);
    });

    test("audits an album, its sheets and its management page", async ({
      page,
    }) => {
      await openAlbum(page);
      await expectNoViolations(page);
      for (const [entry, title] of [
        ["Nom et petit mot", "Nom et petit mot"],
        ["Supprimer l’album", `Supprimer « ${albumTitle()} » ?`],
        ["QR code", "QR code"],
      ] as const) {
        await chooseInAlbumMenu(page, albumTitle(), entry);
        const sheet = page.getByRole("dialog", { name: title });
        await expect(sheet).toBeVisible();
        await expectNoViolations(page);
        await sheet.getByRole("button", { name: "Fermer" }).click();
        await expect(sheet).toBeHidden();
      }
      await page.goto(appUrl(albumEditPath(albumId())));
      await expectNoViolations(page);
    });
  });
}

test("audits the viewer and the reels", async ({ page }) => {
  await openAlbum(page);
  await page.locator("[data-media-tile] a").first().click();
  await expect(page.locator("gallery-viewer")).toBeVisible();
  await expectNoViolations(page);

  await openAlbum(page);
  await page.locator('a[href*="/reels/"]').first().click();
  await expect(page.locator("video-reels")).toBeVisible();
  await expectNoViolations(page);
});
