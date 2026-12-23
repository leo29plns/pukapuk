import { expect, test } from "@playwright/test";

import {
  albumPath,
  albumSlug,
  albumTitle,
  appUrl,
  favoritesPath,
  nextMedia,
  openAlbum,
  resetFavorites,
} from "./helpers.js";

test.beforeEach(async ({ page }) => {
  await resetFavorites(page);
});

test("shows favorites first, a full-bleed mosaic and the photo viewer", async ({
  page,
}) => {
  await page.goto(appUrl("/"));
  const albums = page.getByRole("list", { name: "Albums" });
  await expect(albums).toBeVisible();
  const items = albums.getByRole("listitem");
  await expect(items).toHaveCount(2);
  await expect(items.first()).toContainText("Favoris");
  await expect(items.nth(1)).toContainText(albumTitle());
  const first = await items.first().boundingBox();
  const second = await items.nth(1).boundingBox();
  expect(first).not.toBeNull();
  expect(second).not.toBeNull();
  if (first === null || second === null) {
    throw new Error("Album cards have no layout box");
  }
  expect(Math.abs(first.y - second.y)).toBeLessThanOrEqual(1);

  await page.getByRole("link", { name: new RegExp(albumTitle()) }).click();
  await page.waitForURL((url) => url.pathname === albumPath(albumSlug()));
  const grid = page.getByRole("list", {
    name: `Médias de ${albumTitle()}`,
  });
  await expect(grid).toBeVisible();
  await expect(grid.getByRole("img")).toHaveCount(4);
  expect(await grid.evaluate((element) => getComputedStyle(element).gap)).toBe(
    "2px",
  );
  const gridBox = await grid.boundingBox();
  const viewport = page.viewportSize();
  expect(gridBox).not.toBeNull();
  expect(viewport).not.toBeNull();
  if (gridBox === null || viewport === null) {
    throw new Error("Mosaic has no layout box");
  }
  expect(Math.abs(gridBox.width - viewport.width)).toBeLessThanOrEqual(2);

  await page
    .getByRole("link", {
      name: `Photo 1 de l’album ${albumTitle()}`,
      exact: true,
    })
    .click();
  const photo = page.getByRole("img", {
    name: `Photo 1 de l’album ${albumTitle()}`,
    exact: true,
  });
  await expect(photo).toBeVisible();
  const back = page.getByRole("link", {
    name: `← ${albumTitle()}`,
    exact: true,
  });
  await photo.click();
  await expect(back).toBeHidden();
  await photo.click();
  await expect(back).toBeVisible();

  await page.getByRole("button", { name: "Ajouter aux favoris" }).click();
  await expect(
    page.getByRole("button", { name: "Retirer des favoris" }),
  ).toHaveAttribute("aria-pressed", "true");

  await nextMedia(page);
  const video = page.getByLabel(`Vidéo 2 de l’album ${albumTitle()}`, {
    exact: true,
  });
  await expect(video).toBeVisible();
  await expect(video).toHaveAttribute("controls", "");
  await expect
    .poll(() =>
      video.evaluate((element) => (element as HTMLVideoElement).readyState),
    )
    .toBeGreaterThanOrEqual(1);

  await page.goto(appUrl(favoritesPath()));
  await expect(
    page.getByRole("list", { name: "Médias de Favoris" }).getByRole("img"),
  ).toHaveCount(1);
});

test("plays reels with sound, favorite and a single active video", async ({
  page,
}) => {
  await openAlbum(page);
  await page
    .getByRole("link", {
      name: new RegExp(`Vidéo 2 de l’album ${albumTitle()}`),
    })
    .click();
  const first = page.getByRole("article", { name: "Vidéo 1 sur 2" });
  await expect(first).toBeVisible();
  const firstPath = new URL(page.url()).pathname;
  const video = page.getByLabel(
    `Lecture de la vidéo 1 de l’album ${albumTitle()}`,
    { exact: true },
  );
  await expect(video).toBeVisible();
  await expect
    .poll(() =>
      video.evaluate((element) => (element as HTMLVideoElement).readyState),
    )
    .toBeGreaterThanOrEqual(1);
  await expect(
    first.getByRole("slider", { name: /Progression de la vidéo 1/ }),
  ).toHaveAttribute("max", "1000");

  await first.getByRole("button", { name: "Activer le son" }).click();
  await expect(
    first.getByRole("button", { name: "Couper le son" }),
  ).toBeVisible();
  await expect
    .poll(() =>
      video.evaluate((element) => (element as HTMLVideoElement).muted),
    )
    .toBe(false);
  await first.getByRole("button", { name: "Ajouter aux favoris" }).click();
  await expect(
    first.getByRole("button", { name: "Retirer des favoris" }),
  ).toHaveAttribute("aria-pressed", "true");

  await page.keyboard.press("ArrowDown");
  await page.waitForURL(
    (url) => url.pathname.includes("/reels/") && url.pathname !== firstPath,
  );
  await expect(
    page.getByRole("article", { name: "Vidéo 2 sur 2" }),
  ).toBeInViewport();
  const videos = page.getByLabel(/Lecture de la vidéo/);
  await expect
    .poll(() =>
      videos.evaluateAll(
        (elements) =>
          elements.filter((element) => !(element as HTMLVideoElement).paused)
            .length,
      ),
    )
    .toBeLessThanOrEqual(1);

  await page.goto(appUrl(favoritesPath()));
  await expect(
    page.getByRole("list", { name: "Médias de Favoris" }).getByRole("img"),
  ).toHaveCount(1);
});

test("toggles reel playback by tapping the video", async ({ page }) => {
  await openAlbum(page);
  await page
    .getByRole("link", {
      name: new RegExp(`Vidéo 2 de l’album ${albumTitle()}`),
    })
    .click();
  const video = page.getByLabel(
    `Lecture de la vidéo 1 de l’album ${albumTitle()}`,
    { exact: true },
  );
  await expect(video).toBeVisible();
  await expect
    .poll(() =>
      video.evaluate((element) => (element as HTMLVideoElement).paused),
    )
    .toBe(false);
  await video.click();
  await expect
    .poll(() =>
      video.evaluate((element) => (element as HTMLVideoElement).paused),
    )
    .toBe(true);
  await video.click();
  await expect
    .poll(() =>
      video.evaluate((element) => (element as HTMLVideoElement).paused),
    )
    .toBe(false);
});

test("opens the album QR dialog and exports SVG and PNG", async ({ page }) => {
  await openAlbum(page);
  const label = `QR code de l’album ${albumTitle()}`;
  await page
    .getByRole("button", { name: `Gérer l’album ${albumTitle()}` })
    .click();
  await page
    .locator(`#album-actions-${albumSlug()}`)
    .getByRole("button", { name: "QR code", exact: true })
    .click();
  const dialog = page.getByRole("dialog", { name: label });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText(appUrl(albumPath(albumSlug())));

  for (const extension of ["svg", "png"] as const) {
    const pending = page.waitForEvent("download");
    await dialog
      .getByRole("button", {
        name: `Télécharger en ${extension.toUpperCase()}`,
      })
      .click();
    const download = await pending;
    expect(download.suggestedFilename()).toBe(`${albumSlug()}.${extension}`);
  }
  await dialog.getByRole("button", { name: "Fermer" }).click();
  await expect(dialog).toBeHidden();
});
