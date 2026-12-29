import { changingUsername } from "../env.ts";
import { expect, test } from "./fixtures.js";
import {
  albumId,
  albumPath,
  albumTitle,
  appUrl,
  password,
  username,
} from "./helpers.js";

test.use({ storageState: { cookies: [], origins: [] } });

test("shows the password on request, and hides it before sending", async ({
  page,
}) => {
  await page.goto(appUrl("/login"));
  const field = page.getByLabel("Mot de passe", { exact: true });
  const toggle = page.getByRole("button", { name: "Afficher le mot de passe" });
  await page.getByLabel("Nom d’utilisateur").fill("alice");
  await field.fill("secret");
  await expect(field).toHaveAttribute("type", "password");

  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await expect(field).toHaveAttribute("type", "text");
  await expect(field).toHaveValue("secret");

  await page.evaluate(() => {
    document.addEventListener("submit", (event) => event.preventDefault());
  });
  await field.press("Enter");
  await expect(field).toHaveAttribute("type", "password");
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("redirects to login and returns to the requested album", async ({
    page,
  }) => {
    const path = albumPath(albumId());
    await page.goto(appUrl(path));
    await page.waitForURL((url) => url.pathname === "/login");
    expect(new URL(page.url()).searchParams.get("next")).toBe(path);
    await expect(
      page.getByRole("heading", { name: "Bonjour !" }),
    ).toBeVisible();

    await page
      .getByRole("textbox", { name: "Nom d’utilisateur" })
      .fill(username());
    await page.getByLabel("Mot de passe", { exact: true }).fill(password());
    await Promise.all([
      page.waitForURL((url) => url.pathname === path),
      page.getByRole("button", { name: "Se connecter" }).click(),
    ]);
    await expect(
      page.getByRole("heading", { name: albumTitle(), exact: true }),
    ).toBeVisible();
  });
});

test("changes the password from the account menu", async ({ page }) => {
  const newPassword = "a-better-secret";
  const signIn = async (secret: string): Promise<void> => {
    await page.getByLabel("Nom d’utilisateur").fill(name);
    await page.getByLabel("Mot de passe", { exact: true }).fill(secret);
    await page.getByRole("button", { name: "Se connecter" }).click();
  };
  const change = async (current: string): Promise<void> => {
    await page.getByLabel("Mot de passe actuel").fill(current);
    await page.getByLabel("Nouveau mot de passe").fill(newPassword);
    await page.getByRole("button", { name: "Changer le mot de passe" }).click();
  };
  const name = changingUsername(username(), test.info().retry);

  await page.goto(appUrl("/login"));
  await signIn(password());
  await page.getByRole("button", { name: `Menu du compte ${name}` }).click();
  await page.getByRole("link", { name: "Mon compte" }).click();

  await change("wrong");
  await expect(page.getByRole("alert")).toHaveText(
    "Le mot de passe actuel est incorrect.",
  );
  await change(password());
  await expect(page.getByRole("status")).toContainText(
    "Votre mot de passe est changé.",
  );

  await page.context().clearCookies();
  await page.goto(appUrl("/login"));
  await signIn(newPassword);
  await expect(page).toHaveURL(appUrl("/"));
});
