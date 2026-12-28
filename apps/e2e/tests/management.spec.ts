import { expect, type Page, test } from "./fixtures.js";
import {
  albumTitle,
  appUrl,
  chooseInAlbumMenu,
  createAlbumApi,
  createPhotoAlbum,
  deleteAlbumApi,
  fixturePath,
  heicFixture,
  movFixture,
  openAlbum,
  slowFixture,
} from "./helpers.js";

const fileInput = (page: Page) => page.locator("[data-upload-input]");
const uploads = (page: Page) => page.getByRole("region", { name: "Envois" });
const readyTiles = (page: Page) =>
  page.locator('[data-media-tile][data-status="ready"]');

test("opens the sheets and the file picker from the album menu", async ({
  page,
}) => {
  await openAlbum(page);
  const albumUrl = page.url();

  await chooseInAlbumMenu(page, albumTitle(), "Nom et petit mot");
  const rename = page.getByRole("dialog", { name: "Nom et petit mot" });
  await expect(rename.getByLabel("Nom de l’album")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(rename).toBeHidden();

  const picker = page.waitForEvent("filechooser");
  await chooseInAlbumMenu(page, albumTitle(), "Ajouter des photos");
  expect((await picker).isMultiple()).toBe(true);
  await expect(page.locator("#album-menu")).toBeHidden();

  await chooseInAlbumMenu(page, albumTitle(), "Supprimer l’album");
  const remove = page.getByRole("dialog", {
    name: `Supprimer « ${albumTitle()} » ?`,
  });
  await expect(remove).toBeVisible();
  await page.mouse.click(2, 2);
  await expect(remove).toBeHidden();
  expect(page.url()).toBe(albumUrl);
});

test("creates an album, fills it, edits it and deletes it", async ({
  page,
}, testInfo) => {
  test.setTimeout(90_000);
  const title = `Gestion ${testInfo.project.name} ${testInfo.retry}`;
  await page.goto(appUrl("/"));
  await page.getByRole("link", { name: "Nouvel album" }).click();
  await page.getByLabel("Nom de l’album").fill(title);
  await page.getByRole("button", { name: "Créer l’album" }).click();
  await expect(page.getByText("Album vide")).toBeVisible();
  const albumUrl = page.url();

  // After a click, a page shows before its scripts listen to the user.
  await page.waitForLoadState();
  await fileInput(page).setInputFiles([heicFixture(), movFixture()]);
  await expect(page.locator("[data-media-tile]")).toHaveCount(2);
  // The converted media appear without reloading the page.
  await expect(readyTiles(page)).toHaveCount(2, { timeout: 45_000 });
  await expect(page.getByText("2 éléments", { exact: true })).toBeVisible();
  await expect(uploads(page)).toBeHidden();

  const select = page.getByRole("button", { name: "Sélectionner" });

  await chooseInAlbumMenu(page, title, "Nom et petit mot");
  await page.getByLabel("Nom de l’album").fill(`${title} renommé`);
  await page
    .getByRole("textbox", { name: "Petit mot" })
    .fill("Trois jours de pluie,\net alors ?");
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(
    page.getByRole("heading", { name: `${title} renommé`, exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("paragraph").filter({ hasText: "Trois jours de pluie" }),
  ).toBeVisible();
  expect(page.url()).toBe(albumUrl);
  await page.waitForLoadState();

  await select.click();
  await page.locator("[data-media-tile] label").first().click();
  await page
    .locator("[data-selection-form]")
    .getByRole("button", { name: "Supprimer" })
    .click();
  await page
    .getByRole("dialog", { name: "Supprimer la sélection ?" })
    .getByRole("button", { name: "Supprimer" })
    .click();
  await expect(page.locator("[data-media-tile]")).toHaveCount(1);
  await page.waitForLoadState();

  await chooseInAlbumMenu(page, `${title} renommé`, "Supprimer l’album");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Supprimer l’album" })
    .click();
  await expect(page).toHaveURL(appUrl("/"));
  await expect(page.getByText(title)).toHaveCount(0);
});

test("leaves the selection without keeping any choice", async ({
  page,
}, testInfo) => {
  const album = await createPhotoAlbum(
    page,
    // Some browsers change the accents and the spaces of a file name.
    `Choix-${testInfo.project.name.replaceAll(" ", "-")}`,
    3,
  );
  try {
    await page.goto(appUrl(`/albums/${album.id}`));
    await page.getByRole("button", { name: "Sélectionner" }).click();
    const download = page.getByRole("button", { name: "Télécharger" });
    await expect(download).toBeDisabled();
    const checks = page.locator("[data-media-tile] label");
    await checks.nth(0).click();
    const one = page.waitForEvent("download");
    await download.click();
    expect((await one).suggestedFilename()).toMatch(/\.jpg$/);
    await checks.nth(1).click();
    await expect(page.getByText("2 sélectionnés")).toBeVisible();
    const several = page.waitForEvent("download");
    await download.click();
    expect((await several).suggestedFilename()).toBe(`${album.title}.zip`);
    await page.getByRole("button", { name: "Tout sélectionner" }).click();
    await expect(page.getByText("3 sélectionnés")).toBeVisible();
    await page.getByRole("button", { name: "Tout désélectionner" }).click();
    await expect(page.getByText("Touchez des photos")).toBeVisible();
    await checks.nth(0).click();
    await page.getByRole("button", { name: "Terminé" }).click();
    await expect(download).toBeHidden();
    await page.getByRole("button", { name: "Sélectionner" }).click();
    await expect(page.getByText("Touchez des photos")).toBeVisible();
  } finally {
    await deleteAlbumApi(page, album.id);
  }
});

test("retries only the file whose upload failed", async ({
  page,
}, testInfo) => {
  const album = await createAlbumApi(page, `Retry ${testInfo.project.name}`);
  try {
    await page.goto(appUrl(`/albums/${album.id}`));
    await page.route("**/api/albums/*/media", (route) => route.abort(), {
      times: 1,
    });
    await fileInput(page).setInputFiles(fixturePath("01-photo.jpg"));
    await expect(uploads(page)).toContainText("L’envoi a échoué");
    await uploads(page).getByRole("button", { name: "Réessayer" }).click();
    await expect(readyTiles(page)).toHaveCount(1, { timeout: 15_000 });
    await expect(uploads(page)).toBeHidden();

    await fileInput(page).setInputFiles(fixturePath("01-photo.jpg"));
    await expect(uploads(page)).toContainText("Déjà dans l’album");
  } finally {
    await deleteAlbumApi(page, album.id);
  }
});

test("explains why a file is refused", async ({ page }, testInfo) => {
  const album = await createAlbumApi(page, `Refus ${testInfo.project.name}`);
  try {
    await page.goto(appUrl(`/albums/${album.id}`));
    await fileInput(page).setInputFiles({
      name: "notes.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("ceci n’est pas une photo"),
    });
    await expect(uploads(page)).toContainText("Format non pris en charge");
    await expect(
      uploads(page).getByRole("button", { name: "Réessayer" }),
    ).toBeHidden();
    await uploads(page)
      .getByRole("button", { name: "Fermer les envois" })
      .click();
    await expect(uploads(page)).toBeHidden();
  } finally {
    await deleteAlbumApi(page, album.id);
  }
});

test("offers to convert a damaged file again, or to delete it", async ({
  page,
}, testInfo) => {
  const album = await createAlbumApi(page, `Abîmé ${testInfo.project.name}`);
  try {
    await page.goto(appUrl(`/albums/${album.id}`));
    await fileInput(page).setInputFiles({
      name: "damaged.png",
      mimeType: "image/png",
      buffer: Buffer.concat([
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
        Buffer.from("damaged"),
      ]),
    });
    const retry = page.getByRole("button", { name: /Conversion échouée/ });
    await expect(retry).toBeVisible({ timeout: 15_000 });
    await retry.click();
    await expect(page).toHaveURL(appUrl(`/albums/${album.id}`));
    await expect(retry).toBeVisible({ timeout: 15_000 });
  } finally {
    await deleteAlbumApi(page, album.id);
  }
});

test("prepares the files in the background, until it is cancelled", async ({
  page,
}, testInfo) => {
  const album = await createAlbumApi(page, `Fond ${testInfo.project.name}`);
  try {
    await page.goto(appUrl(`/albums/${album.id}`));
    await fileInput(page).setInputFiles(slowFixture());
    const notice = page.locator("#album-processing");
    await expect(notice).toContainText("Vous pouvez quitter cette page");
    await expect(uploads(page)).toBeHidden();
    // It does not depend on the page that sent the file.
    await page.goto(appUrl("/"));
    await page.goto(appUrl(`/albums/${album.id}`));
    await expect(notice).toContainText("1 élément");
    await notice
      .getByRole("button", { name: "Annuler la préparation" })
      .click();
    await expect(notice).toBeHidden();
    await expect(page.getByText("Album vide")).toBeVisible();
  } finally {
    await deleteAlbumApi(page, album.id);
  }
});

test("cancels every upload that is not finished", async ({
  page,
}, testInfo) => {
  const album = await createAlbumApi(page, `Cancel ${testInfo.project.name}`);
  try {
    await page.goto(appUrl(`/albums/${album.id}`));
    await page.route("**/api/albums/*/media", () => undefined);
    await fileInput(page).setInputFiles([
      fixturePath("01-photo.jpg"),
      fixturePath("02-video.mp4"),
      fixturePath("03-photo.jpg"),
    ]);
    await uploads(page).getByRole("button", { name: "Annuler" }).click();
    await expect(uploads(page).getByText("Annulé")).toHaveCount(3);
    await expect(
      uploads(page).getByRole("button", { name: "Réessayer" }),
    ).toHaveCount(3);
  } finally {
    await page.unroute("**/api/albums/*/media");
    await deleteAlbumApi(page, album.id);
  }
});
