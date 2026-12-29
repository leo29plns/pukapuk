import { apiLoginPath, loginPath, usersPath } from "@pukapuk/contract/identity";

import { ADMIN_USERNAME } from "../env.ts";
import {
  expect,
  type Page,
  settleViewTransition,
  test,
} from "../tests/fixtures.js";
import {
  accountPath,
  albumEditPath,
  albumId,
  albumTitle,
  appUrl,
  chooseInAlbumMenu,
  favoritesPath,
  openAlbum,
  origin,
  password,
  username,
} from "../tests/helpers.js";

/** Leads to what each image shows, named after its key. */
const views: Record<string, (page: Page) => Promise<unknown>> = {
  login: async (page) => {
    await page.context().clearCookies();
    await page.goto(appUrl(loginPath()));
  },
  albums: (page) => page.goto(appUrl("/")),
  "account-menu": async (page) => {
    await page.goto(appUrl("/"));
    await page
      .getByRole("button", { name: `Menu du compte ${username()}` })
      .click();
  },
  "new-album": async (page) => {
    await page.goto(appUrl("/"));
    await page.getByRole("link", { name: "Nouvel album" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
  },
  album: openAlbum,
  "album-menu": async (page) => {
    await openAlbum(page);
    await page
      .getByRole("button", { name: `Gérer l’album ${albumTitle()}` })
      .click();
  },
  "album-deletion": async (page) => {
    await openAlbum(page);
    await chooseInAlbumMenu(page, albumTitle(), "Supprimer l’album");
    await expect(page.getByRole("dialog")).toBeVisible();
  },
  "album-management": (page) => page.goto(appUrl(albumEditPath(albumId()))),
  viewer: async (page) => {
    await openAlbum(page);
    await page.locator("[data-media-tile] a").first().click();
    await expect(page.locator("gallery-viewer")).toBeVisible();
  },
  favorites: (page) => page.goto(appUrl(favoritesPath())),
  account: (page) => page.goto(appUrl(accountPath())),
  users: async (page) => {
    // Signing in ends the current session, which the other pages use.
    await page.context().clearCookies();
    await page.context().request.post(appUrl(apiLoginPath()), {
      headers: { origin: origin() },
      data: { username: ADMIN_USERNAME, password: password() },
    });
    await page.goto(appUrl(usersPath()));
    // The accounts are created during the test, and each date has its width.
    await page.locator("time").evaluateAll((dates) => {
      for (const date of dates) {
        date.textContent = "1 janvier 2026";
      }
    });
  },
  "not-found": (page) => page.goto(appUrl("/nowhere")),
};

for (const [name, open] of Object.entries(views)) {
  for (const colorScheme of ["light", "dark"] as const) {
    test(`${name} ${colorScheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await open(page);
      await settleViewTransition(page);
      await page.waitForLoadState("networkidle");
      await expect(page).toHaveScreenshot(`${name}-${colorScheme}.png`);
    });
  }
}
