import { expect, test } from "@playwright/test";

import { appUrl, resetFavorites, username } from "./helpers.js";

test.beforeEach(async ({ page }) => {
  await resetFavorites(page);
});

test("changes and persists every mode with the enhanced menu", async ({
  page,
}) => {
  await page.goto(appUrl("/"));
  for (const [label, value] of [
    ["Sombre", "dark"],
    ["Clair", "light"],
    ["Système", "system"],
  ] as const) {
    await page
      .getByRole("button", { name: `Menu du compte ${username()}` })
      .click();
    await page.getByRole("radio", { name: label, exact: true }).check({
      force: true,
    });
    await page.getByRole("button", { name: "Appliquer" }).click();
    await expect
      .poll(() => page.evaluate(() => document.documentElement.dataset.mode))
      .toBe(value);
    await page.reload();
    expect(
      await page.evaluate(() => document.documentElement.dataset.mode),
    ).toBe(value);
  }

  await page
    .getByRole("button", { name: `Menu du compte ${username()}` })
    .click();
  await expect(
    page.getByRole("radio", { name: "iOS", exact: true }),
  ).toBeChecked();
  await expect(
    page.getByRole("radio", { name: "Système", exact: true }),
  ).toBeChecked();
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("stores every mode through native forms and renders it on the server", async ({
    page,
  }) => {
    await page.goto(appUrl("/"));
    for (const [label, value] of [
      ["Sombre", "dark"],
      ["Clair", "light"],
      ["Système", "system"],
    ] as const) {
      await page
        .getByRole("button", { name: `Menu du compte ${username()}` })
        .click();
      await page.getByRole("radio", { name: label, exact: true }).check({
        force: true,
      });
      const navigated = page.waitForEvent("framenavigated");
      await page.getByRole("button", { name: "Appliquer" }).click();
      await navigated;

      await expect(page.locator("html")).toHaveAttribute("data-theme", "ios");
      await expect(page.locator("html")).toHaveAttribute("data-mode", value);
      await page
        .getByRole("button", { name: `Menu du compte ${username()}` })
        .click();
      await expect(
        page.getByRole("radio", { name: "iOS", exact: true }),
      ).toBeChecked();
      await expect(
        page.getByRole("radio", { name: label, exact: true }),
      ).toBeChecked();
      await page
        .getByRole("button", { name: `Menu du compte ${username()}` })
        .click();
    }
  });
});
