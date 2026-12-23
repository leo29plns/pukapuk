import { expect, type Locator, test } from "@playwright/test";

import {
  albumSlug,
  albumTitle,
  appUrl,
  createAlbumApi,
  deleteAlbumApi,
  fixturePath,
  openAlbum,
} from "./helpers.js";

function luminance(color: string): number {
  const channels = color
    .match(/[\d.]+/g)
    ?.slice(0, 3)
    .map(Number);
  if (channels?.length !== 3) {
    throw new Error(`Unsupported color: ${color}`);
  }
  const [red, green, blue] = channels.map((value) => {
    const channel = value / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * (red ?? 0) + 0.7152 * (green ?? 0) + 0.0722 * (blue ?? 0);
}

function contrast(first: string, second: string): number {
  const lighter = Math.max(luminance(first), luminance(second));
  const darker = Math.min(luminance(first), luminance(second));
  return (lighter + 0.05) / (darker + 0.05);
}

test("keeps popovers hidden and anchored and centers native dialogs", async ({
  page,
}, testInfo) => {
  await openAlbum(page);
  await page.screenshot({
    path: testInfo.outputPath("album-popover-closed.png"),
    fullPage: true,
  });
  const preferenceTrigger = page.getByRole("button", {
    name: "Choisir le thème et le mode",
  });
  const preferences = page.locator("#preferences-popover");
  await expect(preferences).toBeHidden();
  await preferenceTrigger.click();
  await expect(preferences).toBeVisible();
  const triggerBox = await preferenceTrigger.boundingBox();
  const popoverBox = await preferences.boundingBox();
  const viewport = page.viewportSize();
  if (triggerBox === null || popoverBox === null || viewport === null) {
    throw new Error("Popover geometry is unavailable");
  }
  expect(popoverBox.y).toBeGreaterThanOrEqual(
    triggerBox.y + triggerBox.height - 1,
  );
  expect(popoverBox.x).toBeGreaterThanOrEqual(0);
  expect(popoverBox.y).toBeGreaterThanOrEqual(0);
  expect(popoverBox.x + popoverBox.width).toBeLessThanOrEqual(
    viewport.width + 1,
  );
  expect(popoverBox.y + popoverBox.height).toBeLessThanOrEqual(
    viewport.height + 1,
  );
  await preferenceTrigger.click();
  await expect(preferences).toBeHidden();

  const albumTrigger = page.getByRole("button", {
    name: "Gérer l’album Été",
  });
  const actions = page.locator("#album-actions-ete");
  await expect(actions).toBeHidden();
  await albumTrigger.click();
  await expect(actions).toBeVisible();
  await page.screenshot({
    path: testInfo.outputPath("album-popover-open.png"),
    fullPage: true,
  });
  await actions.getByRole("button", { name: "QR code" }).click();
  await expect(actions).toBeHidden();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await page.screenshot({
    path: testInfo.outputPath("album-dialog.png"),
  });
  const dialogBox = await dialog.boundingBox();
  if (dialogBox === null || viewport === null) {
    throw new Error("Dialog geometry is unavailable");
  }
  expect(
    Math.abs(dialogBox.x + dialogBox.width / 2 - viewport.width / 2),
  ).toBeLessThan(3);
  expect(
    Math.abs(dialogBox.y + dialogBox.height / 2 - viewport.height / 2),
  ).toBeLessThan(3);
  await dialog.getByRole("button", { name: "Fermer" }).click();
  await expect(dialog).toBeHidden();
});

test("keeps album actions and new album menus inside the viewport", async ({
  page,
}) => {
  const viewport = page.viewportSize();
  if (viewport === null) {
    throw new Error("Viewport is unavailable");
  }
  const expectInsideViewport = async (locator: Locator) => {
    const box = await locator.boundingBox();
    if (box === null) {
      throw new Error("Menu has no layout box");
    }
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(viewport.width + 1);
    expect(box.y + box.height).toBeLessThanOrEqual(viewport.height + 1);
  };

  await openAlbum(page);
  const albumTrigger = page.getByRole("button", {
    name: `Gérer l’album ${albumTitle()}`,
  });
  await albumTrigger.click();
  const actions = page.locator(`#album-actions-${albumSlug()}`);
  await expect(actions).toBeVisible();
  await expectInsideViewport(actions);
  await albumTrigger.click();
  await expect(actions).toBeHidden();

  await page.goto(appUrl("/"));
  await page.getByRole("button", { name: "Nouvel album", exact: true }).click();
  const newAlbum = page.locator("#new-album-popover");
  await expect(newAlbum).toBeVisible();
  await expectInsideViewport(newAlbum);
});

test("keeps edit anchors below the sticky bar without horizontal overflow", async ({
  page,
}, testInfo) => {
  await openAlbum(page);
  await page.getByRole("button", { name: "Gérer l’album Été" }).click();
  await page
    .locator("#album-actions-ete")
    .getByRole("link", { name: "Renommer" })
    .click();
  await expect(page).toHaveURL(/\/albums\/ete\/edit#rename$/);
  const bar = await page.locator("body > header").first().boundingBox();
  const section = await page.locator("#rename").boundingBox();
  if (bar === null || section === null) {
    throw new Error("Edit geometry is unavailable");
  }
  expect(section.y).toBeGreaterThanOrEqual(bar.y + bar.height - 2);
  const widths = await page.evaluate(() => ({
    viewport: window.innerWidth,
    html: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));
  expect(widths.html).toBeLessThanOrEqual(widths.viewport);
  expect(widths.body).toBeLessThanOrEqual(widths.viewport);
  await page.screenshot({
    path: testInfo.outputPath("album-edit.png"),
    fullPage: true,
  });

  await page
    .getByRole("button", { name: "Supprimer l’album", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  const viewport = page.viewportSize();
  const dialogBox = await dialog.boundingBox();
  if (dialogBox === null || viewport === null) {
    throw new Error("Delete dialog geometry is unavailable");
  }
  expect(
    Math.abs(dialogBox.x + dialogBox.width / 2 - viewport.width / 2),
  ).toBeLessThan(3);
  await dialog.getByRole("button", { name: "Annuler" }).click();
});

test("loads cascade layers first and keeps viewer icons visible", async ({
  page,
}, testInfo) => {
  await openAlbum(page);
  const stylesheets = await page
    .locator('link[rel="stylesheet"]')
    .evaluateAll((links) =>
      links.map((link) => link.getAttribute("href")).filter(Boolean),
    );
  const first = stylesheets[0];
  if (typeof first !== "string") {
    throw new Error("The first stylesheet is missing");
  }
  const response = await page.request.get(appUrl(first));
  expect(response.ok()).toBeTruthy();
  expect(await response.text()).toMatch(
    /@layer reset,\s*tokens,\s*base,\s*layout,\s*components,\s*utilities/,
  );

  await page.addInitScript(() => {
    Reflect.set(window, "__viewTransitionDone", false);
    window.addEventListener("pagereveal", (event) => {
      if (event.viewTransition === null) {
        Reflect.set(window, "__viewTransitionDone", true);
      } else {
        void event.viewTransition.finished.then(() => {
          Reflect.set(window, "__viewTransitionDone", true);
        });
      }
    });
  });
  await page.locator('ul[aria-label^="Médias"] a').first().click();
  await expect(page.locator("gallery-viewer")).toBeVisible();
  await page.waitForFunction(
    () => Reflect.get(window, "__viewTransitionDone") === true,
  );
  await page.screenshot({
    path: testInfo.outputPath("viewer.png"),
    fullPage: true,
  });
  const favoriteStroke = await page
    .locator("[data-favorite-icon]")
    .evaluate((element) => getComputedStyle(element).stroke);
  expect(favoriteStroke).toBe("rgb(255, 255, 255)");
  const qrColor = await page
    .getByRole("button", { name: /QR code de ce média/ })
    .evaluate((element) => getComputedStyle(element).color);
  expect(qrColor).toBe("rgb(255, 255, 255)");
});

test("keeps the upload completion link readable in dark mode", async ({
  page,
}, testInfo) => {
  const album = await createAlbumApi(
    page,
    `Contraste ${testInfo.project.name}`,
  );
  try {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto(appUrl(`/albums/${album.slug}/edit`));
    await page
      .locator("[data-upload-input]")
      .setInputFiles(fixturePath("01-photo.jpg"));
    await page.getByRole("button", { name: "Envoyer", exact: true }).click();
    const done = page.getByRole("link", { name: "Voir l’album" });
    await expect(done).toBeVisible({ timeout: 15_000 });
    await page.screenshot({
      path: testInfo.outputPath("upload-complete.png"),
      fullPage: true,
    });
    const colors = await done.evaluate((element) => ({
      foreground: getComputedStyle(element).color,
      background: getComputedStyle(element).backgroundColor,
    }));
    expect(
      contrast(colors.foreground, colors.background),
    ).toBeGreaterThanOrEqual(4.5);
  } finally {
    await deleteAlbumApi(page, album.slug);
  }
});
