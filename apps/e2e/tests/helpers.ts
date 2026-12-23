import { expect, type Page } from "@playwright/test";
import {
  type AlbumSummary,
  albumDetailSchema,
  albumPath,
  albumSummarySchema,
  apiAlbumDetailPath,
  apiAlbumMediaPath,
  apiAlbumsPath,
  apiFavoritePath,
  favoritesPath,
} from "@pukapuk/shared";
import sharp from "sharp";

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (value === undefined || value === "") {
    throw new Error(`Missing E2E environment variable ${name}`);
  }
  return value;
}

export function appUrl(path: string): string {
  return new URL(path, requiredEnv("PUKAPUK_E2E_BASE_URL")).href;
}

export function origin(): string {
  return new URL(requiredEnv("PUKAPUK_E2E_BASE_URL")).origin;
}

export function username(): string {
  return requiredEnv("PUKAPUK_E2E_USERNAME");
}

export function password(): string {
  return requiredEnv("PUKAPUK_E2E_PASSWORD");
}

export function albumSlug(): string {
  return requiredEnv("PUKAPUK_E2E_ALBUM_SLUG");
}

export function albumTitle(): string {
  return requiredEnv("PUKAPUK_E2E_ALBUM_TITLE");
}

export function fixturePath(filename: string): string {
  return `${requiredEnv("PUKAPUK_E2E_FIXTURE_DIR")}/${filename}`;
}

export function heicFixture(): string {
  return requiredEnv("PUKAPUK_E2E_HEIC_FIXTURE");
}

export function movFixture(): string {
  return requiredEnv("PUKAPUK_E2E_MOV_FIXTURE");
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

export async function deleteAlbumApi(page: Page, slug: string): Promise<void> {
  const response = await page
    .context()
    .request.delete(appUrl(apiAlbumDetailPath(slug)), {
      headers: { origin: origin() },
    });
  expect(response.ok()).toBeTruthy();
}

export async function resetFavorites(page: Page): Promise<void> {
  const response = await page
    .context()
    .request.get(appUrl("/api/albums/favoris"));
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

export async function openAlbum(page: Page): Promise<void> {
  await page.goto(appUrl(albumPath(albumSlug())));
  await expect(
    page.getByRole("heading", { name: albumTitle(), exact: true }),
  ).toBeVisible();
}

export async function createPhotoAlbum(
  page: Page,
  title: string,
  photoCount: number,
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
      .toBuffer();
    const response = await page
      .context()
      .request.post(appUrl(apiAlbumMediaPath(album.slug)), {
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
          .request.get(appUrl(apiAlbumDetailPath(album.slug)));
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

export async function nextMedia(page: Page): Promise<void> {
  const previousPath = new URL(page.url()).pathname;
  const next = page.getByRole("link", { name: "Média suivant" });
  if (await next.isVisible()) {
    await next.click();
  } else {
    await page.keyboard.press("ArrowRight");
  }
  await page.waitForURL((url) => url.pathname !== previousPath);
}

export { albumPath, favoritesPath };
