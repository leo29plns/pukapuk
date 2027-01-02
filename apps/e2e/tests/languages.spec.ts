import { expect, type Page, test } from "./fixtures.js";
import { appUrl, favoritesPath, openAlbum, username } from "./helpers.js";

test.use({ locale: "en-GB" });

const html = (page: Page) => page.locator("html");

async function chooseLanguage(
  page: Page,
  menu: string,
  label: string,
): Promise<void> {
  await page.getByRole("button", { name: `${menu} ${username()}` }).click();
  await page
    .locator("#account-menu")
    .getByRole("group", { name: /Language|Langue/ })
    .getByText(label, { exact: true })
    .click();
}

test("speaks the language of the browser, until another one is chosen", async ({
  page,
}) => {
  await page.goto(appUrl("/"));
  await expect(html(page)).toHaveAttribute("lang", "en-GB");
  await expect(page.getByRole("link", { name: /Favourites/ })).toHaveCount(2);

  await chooseLanguage(page, "Account menu for", "Français");
  await expect(html(page)).toHaveAttribute("lang", "fr");
  await page.goto(appUrl(favoritesPath()));
  await expect(page.getByRole("heading", { name: "Favoris" })).toBeVisible();

  await chooseLanguage(page, "Menu du compte", "Navigateur");
  await expect(html(page)).toHaveAttribute("lang", "en-GB");
});

test("translates what the scripts write", async ({ page }) => {
  await openAlbum(page);
  await page.getByRole("button", { name: "Select", exact: true }).click();
  await expect(page.getByText("Tap some photos")).toBeVisible();
  await page.locator("[data-media-tile] label").first().click();
  await expect(page.getByText("1 selected")).toBeVisible();
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("changes the language with the form", async ({ page }) => {
    await page.goto(appUrl("/"));
    await chooseLanguage(page, "Account menu for", "Français");
    await page.getByRole("button", { name: "Apply" }).click();
    await expect(html(page)).toHaveAttribute("lang", "fr");
  });
});
