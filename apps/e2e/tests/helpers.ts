import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import {
  type AlbumSummary,
  albumDetailSchema,
  albumEditPath,
  albumPath,
  albumSummarySchema,
  apiAlbumDetailPath,
  apiAlbumMediaPath,
  apiAlbumsPath,
} from "@pukapuk/contract/catalog";
import { apiFavoritePath, favoritesPath } from "@pukapuk/contract/favorites";
import { accountPath } from "@pukapuk/contract/identity";
import sharp, { type Exif } from "sharp";

import { browsers, readEnvironment } from "../env.ts";
import { settleViewTransition } from "./fixtures.js";

function environment() {
  return readEnvironment();
}

export function appUrl(path: string): string {
  return new URL(path, environment().baseURL).href;
}

export function origin(): string {
  return new URL(environment().baseURL).origin;
}

export function username(): string {
  return browsers[test.info().project.name as keyof typeof browsers];
}

export function password(): string {
  return environment().password;
}

export function albumId(): string {
  return environment().albumId;
}

export function albumTitle(): string {
  return environment().albumTitle;
}

export function fixturePath(filename: string): string {
  return `${environment().fixtureDir}/${filename}`;
}

export function heicFixture(): string {
  return environment().heicFixture;
}

export function movFixture(): string {
  return environment().movFixture;
}

export function slowFixture(): string {
  return environment().slowFixture;
}

export async function createAlbumApi(
  page: Page,
  title: string,
): Promise<AlbumSummary> {
  const response = await page.context().request.post(appUrl(apiAlbumsPath()), {
    headers: { origin: origin() },
    data: { title },
  });
  expect(response.status()).toBe(201);
  return albumSummarySchema.parse(await response.json());
}

export async function deleteAlbumApi(
  page: Page,
  albumId: string,
): Promise<void> {
  const response = await page
    .context()
    .request.delete(appUrl(apiAlbumDetailPath(albumId)), {
      headers: { origin: origin() },
    });
  expect(response.ok()).toBeTruthy();
}

export async function resetFavorites(page: Page): Promise<void> {
  const response = await page.context().request.get(appUrl("/api/favorites"));
  expect(response.ok()).toBeTruthy();
  const album = albumDetailSchema.parse(await response.json());
  for (const media of album.media) {
    const removed = await page
      .context()
      .request.delete(appUrl(apiFavoritePath(media.id)), {
        headers: { origin: origin() },
      });
    expect(removed.ok()).toBeTruthy();
  }
}

export async function expectNoViolations(page: Page): Promise<void> {
  // Audits the final colors, not those of a running transition. The light of a
  // skeleton has no end.
  await page.evaluate(() =>
    Promise.allSettled(
      document
        .getAnimations()
        .filter(
          ({ timeline, effect }) =>
            timeline === document.timeline &&
            effect?.getComputedTiming().endTime !== Number.POSITIVE_INFINITY,
        )
        .map((animation) => animation.finished),
    ),
  );
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(results.violations).toEqual([]);
}

export async function openAlbum(page: Page): Promise<void> {
  await page.goto(appUrl(albumPath(albumId())));
  await expect(
    page.getByRole("heading", { name: albumTitle(), exact: true }),
  ).toBeVisible();
  await settleViewTransition(page);
}

export async function createPhotoAlbum(
  page: Page,
  title: string,
  photoCount: number,
  /** What the camera wrote in each photo. */
  exif: (index: number) => Exif = () => ({}),
): Promise<AlbumSummary> {
  const album = await createAlbumApi(page, title);
  for (let index = 0; index < photoCount; index += 1) {
    const buffer = await sharp({
      create: {
        width: index % 2 === 0 ? 96 : 64,
        height: index % 2 === 0 ? 64 : 96,
        channels: 3,
        background: {
          r: (index * 37) % 256,
          g: (index * 67) % 256,
          b: (index * 97) % 256,
        },
      },
    })
      .jpeg()
      .withExif(exif(index))
      .toBuffer();
    const response = await page
      .context()
      .request.post(appUrl(apiAlbumMediaPath(album.id)), {
        headers: { origin: origin() },
        multipart: {
          file: {
            name: `photo-${index}.jpg`,
            mimeType: "image/jpeg",
            buffer,
          },
        },
      });
    expect(response.status()).toBe(202);
  }
  await expect
    .poll(
      async () => {
        const response = await page
          .context()
          .request.get(appUrl(apiAlbumDetailPath(album.id)));
        const detail = albumDetailSchema.parse(await response.json());
        return (
          detail.media.length === photoCount &&
          detail.media.every((media) => media.status === "ready")
        );
      },
      { timeout: 30_000 },
    )
    .toBe(true);
  return album;
}

/** Opens the album menu and chooses one of its entries. */
export async function chooseInAlbumMenu(
  page: Page,
  title: string,
  entry: string,
): Promise<void> {
  await page.getByRole("button", { name: `Gérer l’album ${title}` }).click();
  await page.locator("#album-menu").getByText(entry, { exact: true }).click();
}

export async function nextMedia(page: Page): Promise<void> {
  const next = page.getByRole("link", { name: "Média suivant" });
  await expect(next).toBeAttached();
  await page.waitForLoadState();
  await settleViewTransition(page);
  const previousPath = new URL(page.url()).pathname;
  await page.keyboard.press("ArrowRight");
  await page.waitForURL((url) => url.pathname !== previousPath);
  await settleViewTransition(page);
  await settleFilmstrip(page);
}

/**
 * Waits until the thumbnails stop rolling. Playwright scrolls the whole viewer
 * to reach a moving one, which opens the details and hides the arrows.
 */
async function settleFilmstrip(page: Page): Promise<void> {
  await page.locator("[data-viewer-strip]").evaluate(async (strip) => {
    let previous = Number.NaN;
    for (let still = 0; still < 5; ) {
      await new Promise(requestAnimationFrame);
      still = strip.scrollLeft === previous ? still + 1 : 0;
      previous = strip.scrollLeft;
    }
  });
}

export { accountPath, albumEditPath, albumPath, favoritesPath };
