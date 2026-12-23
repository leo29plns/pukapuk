import { expect, type Page } from "@playwright/test";
import {
  albumDetailSchema,
  albumPath,
  apiFavoritePath,
  favoritesPath,
} from "@pukapuk/shared";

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

export { albumPath, favoritesPath };
