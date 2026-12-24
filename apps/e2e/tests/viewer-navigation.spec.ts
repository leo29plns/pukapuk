import { expect, settleViewTransition, test } from "./fixtures.js";
import {
  albumPath,
  albumSlug,
  albumTitle,
  appUrl,
  createPhotoAlbum,
  deleteAlbumApi,
  nextMedia,
  openAlbum,
} from "./helpers.js";

test("returns to the album with a single back after several next", async ({
  page,
}) => {
  await openAlbum(page);
  await page
    .getByRole("link", {
      name: `Photo 1 de l’album ${albumTitle()}`,
      exact: true,
    })
    .click();
  await expect(page.locator("gallery-viewer")).toBeVisible();

  for (const mode of ["link", "keyboard", "link"] as const) {
    await settleViewTransition(page);
    const previousPath = new URL(page.url()).pathname;
    const next = page.getByRole("link", { name: "Média suivant" });
    if (mode === "keyboard" || !(await next.isVisible())) {
      await page.keyboard.press("ArrowRight");
    } else {
      await next.click();
    }
    await page.waitForURL((url) => url.pathname !== previousPath);
    await expect(page.locator("gallery-viewer")).toBeVisible();
  }

  await page.goBack();
  await expect(page).toHaveURL(appUrl(albumPath(albumSlug())));
  await expect(
    page.getByRole("list", { name: `Médias de ${albumTitle()}` }),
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

test("restores the album scroll position when leaving a photo", async ({
  page,
}, testInfo) => {
  const album = await createPhotoAlbum(
    page,
    `Défilement ${testInfo.project.name}`,
    13,
  );
  try {
    await page.goto(appUrl(albumPath(album.slug)));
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
    await expect(page).toHaveURL(appUrl(albumPath(album.slug)));

    const after = await target.boundingBox();
    if (after === null) {
      throw new Error("Tile has no layout box after returning");
    }
    expect(Math.abs(after.y - before.y)).toBeLessThanOrEqual(2);
    expect(Math.abs(after.x - before.x)).toBeLessThanOrEqual(2);
  } finally {
    await deleteAlbumApi(page, album.slug);
  }
});
