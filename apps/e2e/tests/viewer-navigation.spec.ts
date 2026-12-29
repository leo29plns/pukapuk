import { expect, settleViewTransition, test } from "./fixtures.js";
import {
  albumId,
  albumPath,
  albumTitle,
  appUrl,
  createPhotoAlbum,
  deleteAlbumApi,
  nextMedia,
  openAlbum,
} from "./helpers.js";

test("moves with links and keys, stops at the end, goes back once", async ({
  page,
}) => {
  await openAlbum(page);
  await page.locator("[data-media-tile] a").first().click();
  await expect(page.getByLabel("Média précédent")).toHaveCount(0);

  await nextMedia(page);
  await page.getByRole("link", { name: /^(Photo|Vidéo) 3$/ }).click();
  await expect(
    page.getByRole("img", { name: `Photo 3 de l’album ${albumTitle()}` }),
  ).toBeVisible();
  await nextMedia(page);
  await expect(page.getByLabel("Média suivant")).toHaveCount(0);

  await page.goBack();
  await expect(page).toHaveURL(appUrl(albumPath(albumId())));
});

test("slides the pictures under an interface that stays in place", async ({
  page,
}) => {
  await openAlbum(page);
  await page.locator("[data-media-tile] a").first().click();
  await settleViewTransition(page);
  const viewer = page.locator("gallery-viewer");
  await viewer.evaluate((element) => {
    element.dataset.witness = "same";
  });
  const back = page.getByRole("link", { name: `Retour à ${albumTitle()}` });
  const before = await back.boundingBox();

  await page.keyboard.press("ArrowRight");
  await expect(
    page.getByLabel(`Vidéo 2 de l’album ${albumTitle()}`),
  ).toBeVisible();
  await expect(viewer).toHaveAttribute("data-witness", "same");
  expect(await back.boundingBox()).toEqual(before);
  await expect(page.locator("[data-viewer-strip] [aria-current]")).toHaveCount(
    1,
  );
  await expect(page.locator("[data-viewer-status]")).toContainText("Vidéo 2");

  await page.reload();
  await expect(
    page.getByLabel(`Vidéo 2 de l’album ${albumTitle()}`),
  ).toBeVisible();
});

test("swipes from a video to its neighbor outside the control bar", async ({
  page,
}) => {
  await openAlbum(page);
  await page
    .getByRole("link", {
      name: `Photo 1 de l’album ${albumTitle()}`,
      exact: true,
    })
    .click();
  await nextMedia(page);
  const video = page.getByLabel(`Vidéo 2 de l’album ${albumTitle()}`, {
    exact: true,
  });
  await expect(video).toBeVisible();
  const box = await video.boundingBox();
  if (box === null) {
    throw new Error("Video has no layout box");
  }
  const centerY = box.y + box.height / 2;
  const startX = box.x + box.width * 0.8;
  const endX = box.x + box.width * 0.2;
  const videoPath = new URL(page.url()).pathname;

  await video.dispatchEvent("pointerdown", {
    isPrimary: true,
    bubbles: true,
    clientX: startX,
    clientY: box.y + box.height - 8,
  });
  await video.dispatchEvent("pointerup", {
    isPrimary: true,
    bubbles: true,
    clientX: endX,
    clientY: box.y + box.height - 8,
  });
  expect(new URL(page.url()).pathname).toBe(videoPath);

  await video.dispatchEvent("pointerdown", {
    isPrimary: true,
    bubbles: true,
    clientX: startX,
    clientY: centerY,
  });
  await video.dispatchEvent("pointerup", {
    isPrimary: true,
    bubbles: true,
    clientX: endX,
    clientY: centerY,
  });
  await page.waitForURL((url) => url.pathname !== videoPath);
  await expect(
    page.getByRole("img", {
      name: `Photo 3 de l’album ${albumTitle()}`,
      exact: true,
    }),
  ).toBeVisible();
});

test("goes back to the last photo seen, even far from the first one", async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 390, height: 320 });
  const album = await createPhotoAlbum(
    page,
    `Loin ${testInfo.project.name}`,
    13,
  );
  try {
    await page.addInitScript(() => {
      window.addEventListener("pagereveal", ({ viewTransition }) => {
        void viewTransition?.ready.then(() => {
          document.documentElement.dataset.moved = String(
            document
              .getAnimations()
              .some(
                ({ effect }) =>
                  effect instanceof KeyframeEffect &&
                  effect.pseudoElement ===
                    "::view-transition-group(shared-media)",
              ),
          );
        });
      });
    });
    await page.goto(appUrl(albumPath(album.id)));
    const tiles = page.locator("[data-media-tile] a");
    await expect(tiles.last()).not.toBeInViewport();
    await tiles.first().click();
    await settleViewTransition(page);
    await page.waitForLoadState();
    // Far away in the strip: dispatched, as a real click would scroll to it.
    await page
      .locator("[data-viewer-strip] a")
      .last()
      .dispatchEvent("click", { button: 0 });
    await expect(page.locator("[data-viewer-status]")).toContainText(
      "Photo 13",
    );

    await page.locator("[data-viewer-back]").click();
    await expect(page).toHaveURL(appUrl(albumPath(album.id)));
    await settleViewTransition(page);
    await page.waitForLoadState();
    await expect(page.locator("html")).toHaveAttribute("data-moved", "true");
    await expect(tiles.last()).toBeInViewport();

    // A gesture of the browser comes back without this transition.
    await tiles.first().evaluate((tile: HTMLElement) => {
      tile.scrollIntoView();
      tile.click();
    });
    // Unlike a click of Playwright, this one does not wait for the next page.
    await page.waitForURL((url) => url.pathname !== albumPath(album.id));
    await settleViewTransition(page);
    await page.waitForLoadState();
    await page
      .locator("[data-viewer-strip] a")
      .last()
      .dispatchEvent("click", { button: 0 });
    await expect(page.locator("[data-viewer-status]")).toContainText(
      "Photo 13",
    );
    await page.evaluate(() => {
      window.addEventListener("pagehide", () => {
        sessionStorage.removeItem("pukapuk:transition");
      });
      history.back();
    });
    await expect(page).toHaveURL(appUrl(albumPath(album.id)));
    await settleViewTransition(page);
    await expect(tiles.last()).toBeInViewport();
  } finally {
    await deleteAlbumApi(page, album.id);
  }
});

test("reaches every photo from the filmstrip", async ({ page }, testInfo) => {
  test.slow();
  const count = 60;
  const album = await createPhotoAlbum(
    page,
    `Bande ${testInfo.project.name}`,
    count,
  );
  try {
    await page.goto(appUrl(albumPath(album.id)));
    await page.locator("[data-media-tile] a").first().click();
    await settleViewTransition(page);
    const strip = page.locator("[data-viewer-strip]");
    const last = strip.getByRole("link", { name: `Photo ${count}` });
    await expect(async () => {
      await strip.evaluate((element) => {
        element.scrollLeft = element.scrollWidth;
      });
      await expect(last).toBeInViewport({ timeout: 500 });
    }).toPass();
    await last.dispatchEvent("click", { button: 0 });
    await expect(page.locator("[data-viewer-status]")).toContainText(
      `Photo ${count}`,
    );
    await expect(last).toHaveAttribute("aria-current", "true");
    await expect(last).toBeInViewport();
  } finally {
    await deleteAlbumApi(page, album.id);
  }
});

test("restores the album scroll position when leaving a photo", async ({
  page,
}, testInfo) => {
  const album = await createPhotoAlbum(
    page,
    `Défilement ${testInfo.project.name}`,
    13,
  );
  try {
    await page.goto(appUrl(albumPath(album.id)));
    const grid = page.getByRole("list", { name: `Médias de ${album.title}` });
    const tiles = grid.getByRole("listitem");
    await expect(tiles).toHaveCount(13);
    const target = tiles.nth(10);
    await expect
      .poll(() =>
        page.evaluate(() =>
          Array.from(document.images).every((image) => image.complete),
        ),
      )
      .toBe(true);
    const viewport = page.viewportSize();
    if (viewport === null) {
      throw new Error("Viewport is unavailable");
    }
    const scrollWidth = await page.evaluate(
      () => document.documentElement.scrollWidth,
    );
    expect(scrollWidth).toBeLessThanOrEqual(viewport.width);
    await target.scrollIntoViewIfNeeded();
    const scrollBefore = await page.evaluate(() => window.scrollY);
    expect(scrollBefore).toBeGreaterThan(0);
    const before = await target.boundingBox();
    if (before === null) {
      throw new Error("Tile has no layout box");
    }

    await target.getByRole("link").click();
    await expect(page.locator("gallery-viewer")).toBeVisible();
    await settleViewTransition(page);
    await page.keyboard.press("Escape");
    await expect(page).toHaveURL(appUrl(albumPath(album.id)));
    await settleViewTransition(page);

    const after = await target.boundingBox();
    if (after === null) {
      throw new Error("Tile has no layout box after returning");
    }
    expect(Math.abs(after.y - before.y)).toBeLessThanOrEqual(2);
    expect(Math.abs(after.x - before.x)).toBeLessThanOrEqual(2);
  } finally {
    await deleteAlbumApi(page, album.id);
  }
});

test("downloads the original and chooses the cover from the viewer", async ({
  page,
}, testInfo) => {
  const album = await createPhotoAlbum(
    page,
    `Couverture ${testInfo.project.name}`,
    3,
  );
  try {
    await page.goto(appUrl(albumPath(album.id)));
    await page.locator("[data-media-tile] a").first().click();
    await expect(page).toHaveURL(new RegExp(`${album.id}/`));
    await settleViewTransition(page);
    const viewerUrl = page.url();

    const pending = page.waitForEvent("download");
    await page.getByRole("link", { name: "Télécharger la photo" }).click();
    expect((await pending).suggestedFilename()).toMatch(/\.jpg$/);

    const menu = page.getByRole("button", { name: "Autres actions" });
    const choose = page.getByRole("button", {
      name: "Choisir comme couverture",
    });
    const chosen = page.getByRole("button", { name: "Couverture actuelle" });
    // The first photo is the cover until another one is chosen.
    await menu.click();
    await expect(chosen).toBeDisabled();
    // Only closes the menu.
    await page.keyboard.press("Escape");
    await expect(chosen).toBeHidden();
    expect(page.url()).toBe(viewerUrl);

    await nextMedia(page);
    await menu.click();
    await choose.click();
    await expect(chosen).toBeDisabled();
    await page.keyboard.press("Escape");
    // The neighbor, asked for in advance, is not the cover anymore.
    await page.keyboard.press("ArrowLeft");
    await expect(page).toHaveURL(viewerUrl);
    await menu.click();
    await expect(choose).toBeEnabled();
  } finally {
    await deleteAlbumApi(page, album.id);
  }
});
