import { expect, test } from "@playwright/test";
import { addMediaResponseSchema, albumDetailSchema } from "@pukapuk/shared";

import { appUrl, deleteAlbumApi, fixturePath } from "./helpers.js";

test.use({ javaScriptEnabled: false });

test("creates, renames and uploads multiple files without JavaScript", async ({
  page,
}, testInfo) => {
  test.setTimeout(120_000);
  const title = `Natif ${testInfo.project.name}`;
  await page.goto(appUrl("/"));
  await page.getByRole("button", { name: "Nouvel album", exact: true }).click();
  await page.getByLabel("Nom de l’album").fill(title);
  await page.getByRole("button", { name: "Créer l’album" }).click();
  await expect(
    page.getByRole("heading", { name: title, exact: true }),
  ).toBeVisible();
  const albumUrl = page.url();
  const slug = new URL(albumUrl).pathname.split("/").filter(Boolean).at(-1);
  if (slug === undefined) {
    throw new Error("The created album slug is missing");
  }

  try {
    await page.goto(`${albumUrl}/edit`);
    await page
      .locator("[data-upload-input]")
      .setInputFiles([
        fixturePath("01-photo.jpg"),
        fixturePath("02-video.mp4"),
      ]);
    const uploaded = page.waitForResponse("**/api/albums/*/media");
    await page.getByRole("button", { name: "Envoyer", exact: true }).click();
    const response = await uploaded;
    expect(response.status()).toBe(202);
    const result = addMediaResponseSchema.parse(await response.json());
    expect(Array.isArray(result)).toBe(true);
    expect(result).toHaveLength(2);

    await expect
      .poll(
        async () => {
          const response = await page
            .context()
            .request.get(appUrl(`/api/albums/${slug}`));
          const detail = albumDetailSchema.parse(await response.json());
          return detail.media.filter((media) => media.status === "ready")
            .length;
        },
        { timeout: 90_000 },
      )
      .toBe(2);
    await page.goto(`${albumUrl}/edit`);
    await expect(page.locator('[data-status="ready"]')).toHaveCount(2);
    const renamed = `${title} renommé`;
    await page.getByLabel("Titre", { exact: true }).fill(renamed);
    await page.getByRole("button", { name: "Enregistrer le titre" }).click();
    await expect(
      page.getByRole("heading", { name: renamed, exact: true }),
    ).toBeVisible();
    expect(page.url()).toBe(albumUrl);
  } finally {
    await deleteAlbumApi(page, slug);
  }
});
