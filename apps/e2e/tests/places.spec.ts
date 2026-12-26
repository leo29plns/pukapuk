import AxeBuilder from "@axe-core/playwright";
import type { AlbumSummary } from "@pukapuk/shared";

import { expect, type Page, settleViewTransition, test } from "./fixtures.js";
import {
  appUrl,
  chooseInAlbumMenu,
  createPhotoAlbum,
  deleteAlbumApi,
} from "./helpers.js";

const tiles = "https://tile.openstreetmap.org/**";
/** One transparent pixel. */
const tile = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "base64",
);

/** Two photos in Ajaccio, then one in Bastia, from the newest to the oldest. */
const createTrip = (page: Page, title: string): Promise<AlbumSummary> =>
  createPhotoAlbum(page, title, 4, (index) => ({
    IFD0: { Make: "Apple", Model: "iPhone 12 mini" },
    IFD2: {
      DateTimeOriginal: `2026:05:0${9 - index} 12:00:00`,
      OffsetTimeOriginal: "+00:00",
    },
    ...(index === 3
      ? {}
      : {
          IFD3: {
            GPSLatitudeRef: "N",
            GPSLatitude: index === 2 ? "42/1 42/1 0/1" : "41/1 55/1 0/1",
            GPSLongitudeRef: "E",
            GPSLongitude: index === 2 ? "9/1 27/1 0/1" : "8/1 44/1 0/1",
          },
        }),
  }));

async function expectNoViolations(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(violations).toEqual([]);
}

test("sorts an album from the oldest photo, or the other way round", async ({
  page,
}, testInfo) => {
  const album = await createTrip(page, `Tri ${testInfo.project.name}`);
  try {
    await page.goto(appUrl(`/albums/${album.id}`));
    const order = () =>
      page
        .locator("[data-media-tile]")
        .evaluateAll((items) => items.map(({ id }) => id));
    const oldestFirst = await order();
    await chooseInAlbumMenu(page, album.title, "Trier du récent à l’ancien");
    // The page is loaded again: its first tile tells when it is there.
    const firstTile = page.locator("[data-media-tile]").first();
    await expect(firstTile).toHaveId(oldestFirst.at(-1) ?? "");
    await page.waitForLoadState();
    expect(await order()).toEqual([...oldestFirst].reverse());

    // The viewer follows the same order.
    await page.locator("[data-media-tile] a").first().click();
    await expect(page.locator("gallery-viewer header time")).toHaveAttribute(
      "datetime",
      /^2026-05-09/,
    );
    await page.goto(appUrl(`/albums/${album.id}`));
    await chooseInAlbumMenu(page, album.title, "Trier de l’ancien au récent");
    await expect(firstTile).toHaveId(oldestFirst[0] ?? "");
    await page.waitForLoadState();
    expect(await order()).toEqual(oldestFirst);
  } finally {
    await deleteAlbumApi(page, album.id);
  }
});

test("shows the metadata of a photo, then the places of the album", async ({
  page,
}, testInfo) => {
  let requestedTiles = 0;
  await page.route(tiles, (route) => {
    requestedTiles += 1;
    return route.fulfill({ contentType: "image/png", body: tile });
  });
  const album = await createTrip(page, `Lieux ${testInfo.project.name}`);
  try {
    await page.goto(appUrl(`/albums/${album.id}`));
    await page.locator("[data-media-tile] a").nth(1).click();
    await settleViewTransition(page);
    await page.getByRole("button", { name: "Options de ce média" }).click();
    expect(requestedTiles).toBe(0);
    await page.getByRole("button", { name: "Informations" }).click();
    const sheet = page.getByRole("dialog", { name: "Informations" });
    await expect(sheet).toContainText("Apple iPhone 12 mini");
    await expect(sheet).toContainText("42.70000, 9.45000");
    await sheet.getByRole("region", { name: "Carte" }).scrollIntoViewIfNeeded();
    await expect(sheet.locator(".photo-marker")).toHaveCount(1);
    await expect.poll(() => requestedTiles).toBeGreaterThan(0);
    await expectNoViolations(page);

    await sheet
      .getByRole("link", { name: "Voir sur la carte de l’album" })
      .click();
    await expect(page).toHaveURL(/\/carte\?media=/);
    await page.goto(appUrl(`/albums/${album.id}/carte`));
    await expect(page.locator(".photo-marker")).toHaveCount(2);
    const listed = page.locator("[data-map-list] li:visible");
    await expect(listed).toHaveCount(3);
    await expectNoViolations(page);
    await page.getByRole("button", { name: "2 éléments" }).click();
    await expect(listed).toHaveCount(2);
    await listed.first().getByRole("link").click();
    await expect(page.locator("gallery-viewer")).toBeVisible();
  } finally {
    await deleteAlbumApi(page, album.id);
  }
});

test("says when no photo of the album has a place", async ({
  page,
}, testInfo) => {
  const album = await createPhotoAlbum(
    page,
    `Sans lieu ${testInfo.project.name}`,
    1,
  );
  try {
    await page.goto(appUrl(`/albums/${album.id}/carte`));
    await expect(page.getByText("Aucun lieu")).toBeVisible();
  } finally {
    await deleteAlbumApi(page, album.id);
  }
});
