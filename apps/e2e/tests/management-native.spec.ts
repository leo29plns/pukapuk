import { albumDetailSchema } from "@pukapuk/contract/catalog";

import { expect, test } from "./fixtures.js";
import { appUrl, deleteAlbumApi, fixturePath } from "./helpers.js";

test.use({ javaScriptEnabled: false });

test("manages a whole album without JavaScript", async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  const title = `Natif ${testInfo.project.name} ${testInfo.retry}`;
  await page.goto(appUrl("/"));
  await page.getByRole("link", { name: "Nouvel album" }).click();
  await page.getByLabel("Nom de l’album").fill(title);
  await page.getByRole("button", { name: "Créer l’album" }).click();
  await expect(
    page.getByRole("heading", { name: title, exact: true }),
  ).toBeVisible();
  const albumUrl = page.url();
  const id = new URL(albumUrl).pathname.split("/").at(-1) ?? "";

  let deleted = false;
  try {
    await page.getByRole("link", { name: "Ajouter des photos" }).click();
    await page
      .getByRole("button", { name: "Photos et vidéos" })
      .setInputFiles([
        fixturePath("01-photo.jpg"),
        fixturePath("02-video.mp4"),
      ]);
    await page.getByRole("button", { name: "Envoyer" }).click();
    await expect(page).toHaveURL(albumUrl);
    await expect
      .poll(
        async () => {
          const response = await page.request.get(appUrl(`/api/albums/${id}`));
          return albumDetailSchema
            .parse(await response.json())
            .media.map(({ status }) => status);
        },
        { timeout: 90_000 },
      )
      .toEqual(["ready", "ready"]);

    await page.goto(`${albumUrl}/edit`);
    await page.getByLabel("Nom de l’album").fill(`${title} renommé`);
    await page.getByRole("button", { name: "Enregistrer" }).click();
    await expect(
      page.getByRole("heading", { name: `${title} renommé`, exact: true }),
    ).toBeVisible();
    expect(page.url()).toBe(albumUrl);

    await page.goto(albumUrl);
    await page.locator("[data-media-tile] a").first().click();
    const viewerUrl = page.url();
    await page.getByRole("button", { name: "Autres actions" }).click();
    await page.getByRole("button", { name: /couverture/i }).waitFor();
    expect(page.url()).toBe(viewerUrl);
    await page.goto(albumUrl);

    await page.getByRole("button", { name: "Sélectionner" }).click();
    await page.locator("[data-media-tile] label").first().click();
    await page
      .locator("[data-selection-form]")
      .getByRole("button", { name: "Supprimer" })
      .click();
    await expect(page.locator("[data-media-tile]")).toHaveCount(1);

    await page.getByLabel("Je veux supprimer cet album").check();
    await page.getByRole("button", { name: "Supprimer l’album" }).click();
    await expect(page).toHaveURL(appUrl("/"));
    await expect(page.getByText(`${title} renommé`)).toHaveCount(0);
    deleted = true;
  } finally {
    if (!deleted) {
      await deleteAlbumApi(page, id);
    }
  }
});
