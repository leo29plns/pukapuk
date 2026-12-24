import { expect, type Page, test } from "./fixtures.js";
import { appUrl, username } from "./helpers.js";

const choices = [
  ["Sombre", "dark"],
  ["Clair", "light"],
  ["Système", "system"],
] as const;

async function chooseMode(page: Page, label: string): Promise<void> {
  await page
    .getByRole("button", { name: `Menu du compte ${username()}` })
    .click();
  await page.locator("#account-menu").getByText(label, { exact: true }).click();
}

test("applies each mode at once and keeps it", async ({ page }) => {
  await page.goto(appUrl("/"));
  for (const [label, mode] of choices) {
    const saved = page.waitForResponse("**/preferences");
    await chooseMode(page, label);
    await expect(page.locator("html")).toHaveAttribute("data-mode", mode);
    await saved;
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-mode", mode);
  }
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("saves each mode with the form", async ({ page }) => {
    await page.goto(appUrl("/"));
    for (const [label, mode] of choices) {
      await chooseMode(page, label);
      await page.getByRole("button", { name: "Appliquer" }).click();
      await expect(page.locator("html")).toHaveAttribute("data-mode", mode);
      await expect(page.locator("#account-menu")).toBeHidden();
    }
  });
});
