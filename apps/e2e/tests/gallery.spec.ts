import { expect, type Page, settleViewTransition, test } from "./fixtures.js";
import {
  albumId,
  albumPath,
  albumTitle,
  appUrl,
  chooseInAlbumMenu,
  favoritesPath,
  nextMedia,
  openAlbum,
  resetFavorites,
} from "./helpers.js";

const videoTile = (page: Page, position: number) =>
  page.getByRole("link", {
    name: new RegExp(`Vidéo ${position} de l’album ${albumTitle()}`),
  });

const isPaused = (page: Page, position: number) =>
  page
    .getByLabel(`Lecture de la vidéo ${position} de l’album ${albumTitle()}`)
    .evaluate((video: HTMLVideoElement) => video.paused);

test.beforeEach(async ({ page }) => {
  await resetFavorites(page);
});

test("goes from the albums to a photo and marks it as a favorite", async ({
  page,
}) => {
  await page.goto(appUrl("/"));
  const albums = page
    .getByRole("list", { name: "Albums" })
    .getByRole("listitem");
  await expect(albums.first()).toContainText("Favoris");
  const [first, second] = await Promise.all([
    albums.first().boundingBox(),
    albums.nth(1).boundingBox(),
  ]);
  expect(first?.y).toBe(second?.y);

  await page.getByRole("link", { name: new RegExp(albumTitle()) }).click();
  await expect(page).toHaveURL(appUrl(albumPath(albumId())));
  const grid = page.getByRole("list", { name: `Médias de ${albumTitle()}` });
  await expect(grid.getByRole("img")).toHaveCount(4);
  const box = await grid.boundingBox();
  expect(box?.width).toBe(
    await page.evaluate(() => document.documentElement.clientWidth),
  );

  const photoName = `Photo 1 de l’album ${albumTitle()}`;
  await page.getByRole("link", { name: photoName }).click();
  const photo = page.getByRole("img", { name: photoName });
  const back = page.getByRole("link", { name: `Retour à ${albumTitle()}` });
  await expect(back).toBeVisible();
  await page.waitForLoadState();
  await settleViewTransition(page);
  await photo.click();
  await expect(back).toBeHidden();
  await photo.click();
  await expect(back).toBeVisible();

  const favorite = page.getByRole("button", { name: "Favori" });
  await favorite.click();
  await expect(favorite).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("Ajouté aux favoris.")).toBeAttached();
});

test("browses the favorites without leaving them", async ({ page }) => {
  await openAlbum(page);
  await page.locator("[data-media-tile] a").first().click();
  const favorite = page.getByRole("button", { name: "Favori" });
  await expect(favorite).toBeVisible();
  await page.waitForLoadState();
  await settleViewTransition(page);
  await favorite.click();
  await expect(page.getByText("Ajouté aux favoris.")).toBeAttached();

  await page.goto(appUrl(favoritesPath()));
  const tile = page
    .getByRole("list", { name: "Médias de Favoris" })
    .getByRole("link");
  await expect(tile).toHaveCount(1);
  await tile.click();
  await expect(page).toHaveURL(new RegExp(`${favoritesPath()}/[^/]+$`));
  const favoriteUrl = page.url();
  await settleViewTransition(page);
  await page.getByRole("button", { name: "Favori" }).click();
  await expect(page.getByText("Retiré des favoris.")).toBeAttached();
  await page.getByRole("link", { name: "Retour à Favoris" }).click();
  await expect(page).toHaveURL(appUrl(favoritesPath()));
  await page.reload();
  await expect(page.getByText("Aucun favori")).toBeVisible();

  await page.goto(favoriteUrl);
  await expect(page).toHaveURL(new RegExp(`${albumPath(albumId())}/`));
});

test("plays the first video from the title of the album", async ({ page }) => {
  await openAlbum(page);
  await page.getByRole("link", { name: "Lire la première vidéo" }).click();
  await expect(
    page.getByRole("article", { name: "Vidéo 1 sur 2" }),
  ).toBeInViewport();
  await expect.poll(() => isPaused(page, 1)).toBe(false);
});

test("moves the same picture from page to page", async ({ page }) => {
  await page.addInitScript(() => {
    window.addEventListener("pagereveal", ({ viewTransition }) => {
      void viewTransition?.ready.then(() => {
        const moves = document.getAnimations().some(({ effect }) => {
          const target = effect instanceof KeyframeEffect && effect;
          return (
            target &&
            target.pseudoElement === "::view-transition-group(shared-media)"
          );
        });
        document.documentElement.dataset.morph = String(moves);
      });
    });
  });
  const morph = page.locator("html[data-morph=true]");
  const back = (name: string) => page.getByRole("link", { name });

  await page.goto(appUrl("/"));
  await page.getByRole("link", { name: new RegExp(albumTitle()) }).click();
  await expect(back("Retour aux albums")).toBeVisible();
  await expect(morph).toBeAttached();
  await page.locator("[data-media-tile] a").first().click();
  await expect(back(`Retour à ${albumTitle()}`)).toBeVisible();
  await expect(morph).toBeAttached();
  await page.waitForLoadState();
  await back(`Retour à ${albumTitle()}`).click();
  await expect(back("Retour aux albums")).toBeVisible();
  await expect(morph).toBeAttached();
  await back("Retour aux albums").click();
  await expect(page).toHaveURL(appUrl("/"));
  await expect(morph).toBeAttached();
});

test("plays one reel at a time, with sound and progress", async ({
  page,
  browserName,
}) => {
  if (browserName === "webkit") {
    // The Linux player of Playwright, unlike Safari, hangs on looping videos.
    await page.addInitScript(() => {
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        this.loop = false;
        return play.call(this);
      };
    });
  }
  await openAlbum(page);
  await videoTile(page, 2).click();
  const first = page.getByRole("article", { name: "Vidéo 1 sur 2" });
  await expect(first).toBeInViewport();
  const firstUrl = page.url();
  await expect.poll(() => isPaused(page, 1)).toBe(false);
  await expect(
    first.getByRole("slider", { name: "Progression de la vidéo 1" }),
  ).not.toHaveValue("0");

  const video = first.locator("video");
  await video.click();
  expect(await isPaused(page, 1)).toBe(true);
  await video.click();
  await expect.poll(() => isPaused(page, 1)).toBe(false);

  await first.getByRole("button", { name: "Son" }).click();
  expect(
    await video.evaluate((element: HTMLVideoElement) => element.muted),
  ).toBe(false);

  await page.keyboard.press("ArrowDown");
  await expect(
    page.getByRole("article", { name: "Vidéo 2 sur 2" }),
  ).toBeInViewport({ ratio: 0.9 });
  await expect(page).not.toHaveURL(firstUrl);
  await expect.poll(() => isPaused(page, 2)).toBe(false);
  expect(await isPaused(page, 1)).toBe(true);

  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(appUrl(albumPath(albumId())));
});

test("exports the QR code of the album as SVG and PNG", async ({ page }) => {
  await openAlbum(page);
  await chooseInAlbumMenu(page, albumTitle(), "QR code");
  const dialog = page.getByRole("dialog", { name: "QR code" });
  await expect(dialog).toContainText(appUrl(albumPath(albumId())));
  for (const extension of ["svg", "png"]) {
    const pending = page.waitForEvent("download");
    await dialog
      .getByRole("button", { name: `en ${extension.toUpperCase()}` })
      .click();
    expect((await pending).suggestedFilename()).toBe(`ete.${extension}`);
  }
  await dialog.getByRole("button", { name: "Fermer" }).click();
  await expect(dialog).toBeHidden();
});

test("opens the addresses of the QR codes already printed", async ({
  page,
}) => {
  await openAlbum(page);
  const ids = await page
    .locator("[data-media-tile]")
    .evaluateAll((tiles) => tiles.map(({ id }) => id.replace("media-", "")));
  // Written in full on purpose: a change of the helpers must not hide a change
  // of these addresses.
  const album = `/albums/${albumId()}`;
  for (const [path, content] of [
    [album, "media-grid"],
    [`${album}/${ids[0]}`, "gallery-viewer"],
    [`${album}/reels/${ids[1]}`, "video-reels"],
  ] as const) {
    const response = await page.goto(appUrl(path));
    expect(response?.status()).toBe(200);
    expect(response?.request().redirectedFrom()).toBeNull();
    await expect(page).toHaveURL(appUrl(path));
    await expect(page.locator(content)).toBeVisible();
  }
});

test("shows a video of the viewer with native controls", async ({ page }) => {
  await openAlbum(page);
  await page.locator("[data-media-tile] a").first().click();
  await nextMedia(page);
  await expect(
    page.getByLabel(`Vidéo 2 de l’album ${albumTitle()}`),
  ).toHaveAttribute("controls");
});

test("answers an unknown page or medium with a helpful 404", async ({
  page,
}) => {
  for (const path of ["/nulle-part", `${albumPath(albumId())}/inconnu`]) {
    const response = await page.goto(appUrl(path));
    expect(response?.status()).toBe(404);
    await expect(
      page.getByRole("heading", { name: "Introuvable" }),
    ).toBeVisible();
  }
});
