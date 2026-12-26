import { expect, settleViewTransition, test } from "./fixtures.js";
import {
  albumTitle,
  appUrl,
  createPhotoAlbum,
  deleteAlbumApi,
  nextMedia,
} from "./helpers.js";

test("saves a caption when its field is left, and shows it on the photo", async ({
  page,
}, testInfo) => {
  const album = await createPhotoAlbum(
    page,
    `Légendes ${testInfo.project.name}`,
    2,
  );
  try {
    await page.goto(appUrl(`/albums/${album.id}`));
    await page.locator("[data-media-tile] a").first().click();
    await settleViewTransition(page);
    const photoUrl = page.url();
    await page.getByRole("button", { name: "Informations" }).click();
    const field = page.getByRole("textbox", { name: "Légende" });
    await field.fill("Notre premier matin");
    // The arrows stay in the text.
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowLeft");
    expect(page.url()).toBe(photoUrl);
    await page.keyboard.press("Escape");
    await expect(page.getByText("Légende enregistrée.")).toBeVisible();
    await expect(page.locator("[data-viewer-note]")).toHaveText(
      "Notre premier matin",
    );

    // The arrows are hidden while the details are open.
    await page.keyboard.press("ArrowUp");
    await expect(
      page.getByRole("button", { name: "Informations" }),
    ).toHaveAttribute("aria-expanded", "false");
    await nextMedia(page);
    await expect(page.getByRole("textbox", { name: "Légende" })).toHaveValue(
      "",
    );
    await expect(page.locator("[data-viewer-note]")).toBeHidden();

    await page.goto(photoUrl);
    await expect(
      page.getByRole("img", { name: /: Notre premier matin$/ }),
    ).toBeVisible();
    await expect(page.locator("[data-viewer-note]")).toBeVisible();

    // Text still being written is kept when the page closes.
    await page
      .getByRole("textbox", { name: "Légende" })
      .fill("Notre premier soir");
    await page.goto(appUrl("/"));
    await page.goto(photoUrl);
    await expect(page.getByRole("textbox", { name: "Légende" })).toHaveValue(
      "Notre premier soir",
    );
  } finally {
    await deleteAlbumApi(page, album.id);
  }
});

test("leads from a reel to the details of the video", async ({ page }) => {
  await page.goto(appUrl("/"));
  await page.getByRole("link", { name: albumTitle() }).first().click();
  await page.getByRole("link", { name: "Lire la première vidéo" }).click();
  await settleViewTransition(page);
  await page
    .getByRole("link", { name: "Informations et légende" })
    .first()
    .click();
  await expect(page).toHaveURL(/#details$/);
  await expect(page.getByRole("textbox", { name: "Légende" })).toBeInViewport();
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("writes a caption with the native form", async ({ page }, testInfo) => {
    const album = await createPhotoAlbum(
      page,
      `Légende native ${testInfo.project.name}`,
      1,
    );
    try {
      await page.goto(appUrl(`/albums/${album.id}`));
      await page.locator("[data-media-tile] a").first().click();
      await page.getByRole("textbox", { name: "Légende" }).fill("Sans script");
      await page.getByRole("button", { name: "Enregistrer" }).click();
      await expect(page.locator("[data-viewer-note]")).toHaveText(
        "Sans script",
      );
    } finally {
      await deleteAlbumApi(page, album.id);
    }
  });
});
