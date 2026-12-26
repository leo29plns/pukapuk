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
    const photoUrl = page.url();
    expect(requestedTiles).toBe(0);
    const info = page.getByRole("button", { name: "Informations" });
    await info.click();
    await expect(info).toHaveAttribute("aria-expanded", "true");
    const details = page.locator('[data-viewer-part="details"]');
    await expect(details).toContainText("Apple iPhone 12 mini");
    await expect(details).toContainText("42.70000, 9.45000");
    await expect(details.locator(".photo-marker")).toHaveCount(1);
    await expect.poll(() => requestedTiles).toBeGreaterThan(0);
    await expectNoViolations(page);

    // Anywhere on the card opens the map of the album, which leads back here.
    await details.getByRole("region", { name: "Carte" }).click({ force: true });
    await expect(page).toHaveURL(/\/carte\?media=/);
    await settleViewTransition(page);
    await page.getByRole("link", { name: "Retour au média" }).click();
    await expect(page).toHaveURL(photoUrl);
    await settleViewTransition(page);
    // The details are still open, so that the map returns to its card.
    await expect(info).toHaveAttribute("aria-expanded", "true");
    await expect(details.getByRole("region", { name: "Carte" })).toBeInViewport(
      { ratio: 0.9 },
    );
    await page.locator("[data-viewer-back]").click();
    await expect(page).toHaveURL(appUrl(`/albums/${album.id}`));

    await settleViewTransition(page);
    await page.getByRole("link", { name: "Carte de l’album" }).click();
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

test("reveals the details by scrolling under the picture", async ({
  page,
}, testInfo) => {
  await page.route(tiles, (route) =>
    route.fulfill({ contentType: "image/png", body: tile }),
  );
  const album = await createTrip(page, `Détails ${testInfo.project.name}`);
  try {
    await page.goto(appUrl(`/albums/${album.id}`));
    await page.locator("[data-media-tile] a").nth(1).click();
    await settleViewTransition(page);
    const card = page.getByRole("link", {
      name: "Voir sur la carte de l’album",
    });
    await expect(card).not.toBeInViewport();
    await page.waitForLoadState();
    await page.keyboard.press("ArrowDown");
    await expect(card).toBeInViewport();
    // The next photo keeps the details open, with its own place.
    await page.keyboard.press("ArrowRight");
    await expect(page.locator('[data-viewer-part="details"]')).toContainText(
      "41.91667",
    );
    await expect(card).toBeInViewport();
    await page.keyboard.press("ArrowUp");
    await expect(card).not.toBeInViewport();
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
    await page.goto(appUrl(`/albums/${album.id}`));
    await expect(
      page.getByRole("link", { name: "Carte de l’album" }),
    ).toHaveCount(0);
    await page.goto(appUrl(`/albums/${album.id}/carte`));
    await expect(page.getByText("Aucun lieu")).toBeVisible();
  } finally {
    await deleteAlbumApi(page, album.id);
  }
});
