import { expect, test } from "./fixtures.js";

import {
  albumId,
  albumTitle,
  appUrl,
  createAlbumApi,
  deleteAlbumApi,
  fixturePath,
  heicFixture,
  movFixture,
  openAlbum,
} from "./helpers.js";

test("opens rename and delete sheets and the native picker from the album menu", async ({
  page,
}) => {
  await openAlbum(page);
  const albumUrl = page.url();
  const menu = page.getByRole("button", {
    name: `Gérer l’album ${albumTitle()}`,
  });
  const menuPanel = page.locator(`#album-actions-${albumId()}`);

  await menu.click();
  await menuPanel.getByRole("link", { name: "Renommer" }).click();
  const rename = page.getByRole("dialog", { name: "Renommer l’album" });
  await expect(rename).toBeVisible();
  expect(page.url()).toBe(albumUrl);
  await rename.getByRole("button", { name: "Fermer" }).click();
  await expect(rename).toBeHidden();

  await menu.click();
  const fileChooser = page.waitForEvent("filechooser");
  await menuPanel.getByRole("link", { name: "Ajouter des photos" }).click();
  await fileChooser;
  expect(page.url()).toBe(albumUrl);
  await expect(menuPanel).toBeHidden();

  await menu.click();
  await menuPanel.getByRole("link", { name: "Supprimer l’album" }).click();
  const remove = page.getByRole("dialog", {
    name: `Supprimer « ${albumTitle()} » ?`,
  });
  await expect(remove).toBeVisible();
  expect(page.url()).toBe(albumUrl);
  await remove.getByRole("button", { name: "Annuler" }).click();
  await expect(remove).toBeHidden();
});

test("manages an album and its media from the mosaic", async ({
  page,
}, testInfo) => {
  const title = `Gestion ${testInfo.project.name}`;
  await page.goto(appUrl("/"));
  await page.getByRole("button", { name: "Nouvel album", exact: true }).click();
  await page.getByLabel("Nom de l’album").fill(title);
  await page.getByRole("button", { name: "Créer l’album" }).click();
  await expect(
    page.getByRole("heading", { name: title, exact: true }),
  ).toBeVisible();
  const albumUrl = page.url();
  const albumId = new URL(albumUrl).pathname.split("/").filter(Boolean).at(-1);
  if (albumId === undefined) {
    throw new Error("The created album albumId is missing");
  }

  await page
    .locator("[data-upload-input]")
    .setInputFiles([heicFixture(), movFixture()]);
  await expect(page.locator("[data-upload-item]")).toHaveCount(2);
  await expect(
    page.locator('[data-upload-item][data-state="ready"]'),
  ).toHaveCount(2, { timeout: 30_000 });
  await expect(page.locator("[data-upload-count]")).toHaveText(
    "Ajout de 2 sur 2",
  );
  await page.reload();

  await page.getByRole("button", { name: "Sélectionner", exact: true }).click();
  await page.locator('input[name="coverMediaId"]').first().check();
  await page.getByRole("button", { name: "Couverture", exact: true }).click();
  await expect(page).toHaveURL(albumUrl);

  const renamed = `${title} renommé`;
  await page.getByRole("button", { name: `Gérer l’album ${title}` }).click();
  await page
    .locator(`#album-actions-${albumId}`)
    .getByRole("link", { name: "Renommer" })
    .click();
  const rename = page.getByRole("dialog", { name: "Renommer l’album" });
  await rename.getByLabel("Titre", { exact: true }).fill(renamed);
  await rename.getByRole("button", { name: "Enregistrer le titre" }).click();
  await expect(page).toHaveURL(albumUrl);
  await expect(
    page.getByRole("heading", { name: renamed, exact: true }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Sélectionner", exact: true }).click();
  const selections = page.locator('input[name="mediaId"]');
  await expect(selections).toHaveCount(2);
  await selections.last().check();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Supprimer", exact: true }).click();
  await expect(page).toHaveURL(albumUrl);
  await expect(page.locator("[data-media-tile]")).toHaveCount(1);

  await page.getByRole("button", { name: `Gérer l’album ${renamed}` }).click();
  await page
    .locator(`#album-actions-${albumId}`)
    .getByRole("link", { name: "Supprimer l’album" })
    .click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText(renamed);
  await expect(dialog).toContainText("1 élément");
  await page.getByRole("button", { name: "Supprimer définitivement" }).click();
  await expect(page).toHaveURL(appUrl("/?deleted=album"));
  await expect(
    page.getByRole("heading", { name: renamed, exact: true }),
  ).toHaveCount(0);
});

test("retries a failed file without resubmitting the others", async ({
  page,
}, testInfo) => {
  const album = await createAlbumApi(page, `Retry ${testInfo.project.name}`);
  try {
    await page.goto(appUrl(`/albums/${album.id}`));
    let fail = true;
    await page.route("**/api/albums/*/media", async (route) => {
      if (fail) {
        fail = false;
        await route.fulfill({
          status: 500,
          contentType: "application/json",
          body: JSON.stringify({ message: "Temporary failure" }),
        });
      } else {
        await route.continue();
      }
    });
    await page
      .locator("[data-upload-input]")
      .setInputFiles(fixturePath("01-photo.jpg"));
    const item = page.locator('[data-upload-item][data-state="failed"]');
    await expect(item).toContainText("Échec de l’envoi. Réessayez.");
    await item.getByRole("button", { name: "Réessayer" }).click();
    await expect(
      page.locator('[data-upload-item][data-state="ready"]'),
    ).toHaveCount(1, { timeout: 15_000 });
  } finally {
    await deleteAlbumApi(page, album.id);
  }
});

test("reports an unsupported file without offering a retry", async ({
  page,
}, testInfo) => {
  const album = await createAlbumApi(page, `Refus ${testInfo.project.name}`);
  try {
    await page.goto(appUrl(`/albums/${album.id}`));
    await page.locator("[data-upload-input]").setInputFiles({
      name: "notes.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("ceci n’est pas une photo"),
    });
    const item = page.locator('[data-upload-item][data-state="failed"]');
    await expect(item).toContainText("Format non pris en charge");
    await expect(item).toContainText("JPEG, PNG, WebP, HEIC, MP4 et MOV");
    await expect(item.getByRole("button", { name: "Réessayer" })).toBeHidden();
  } finally {
    await deleteAlbumApi(page, album.id);
  }
});

test("cancels the current request and the remaining queue", async ({
  page,
}, testInfo) => {
  const album = await createAlbumApi(page, `Cancel ${testInfo.project.name}`);
  let release: () => void = () => {
    throw new Error("The request gate is not initialized");
  };
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  try {
    await page.route("**/api/albums/*/media", async (route) => {
      await gate;
      await route.continue();
    });
    await page.goto(appUrl(`/albums/${album.id}`));
    const requested = page.waitForRequest("**/api/albums/*/media");
    await page
      .locator("[data-upload-input]")
      .setInputFiles([
        fixturePath("01-photo.jpg"),
        fixturePath("03-photo.jpg"),
      ]);
    await requested;
    await page.getByRole("button", { name: "Annuler", exact: true }).click();
    release();
    await expect(
      page.getByText("Envoi annulé. Vous pouvez réessayer."),
    ).toBeVisible();
    await expect(
      page.locator('[data-upload-item][data-state="cancelled"]').first(),
    ).toBeVisible();
  } finally {
    release();
    await page.unroute("**/api/albums/*/media");
    await deleteAlbumApi(page, album.id);
  }
});
