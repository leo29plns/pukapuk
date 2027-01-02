import { usersPath } from "@pukapuk/contract/identity";

import { ADMIN_USERNAME, changingUsername } from "../env.ts";
import { expect, type Page, test } from "./fixtures.js";
import {
  albumTitle,
  appUrl,
  expectNoViolations,
  password,
  username,
} from "./helpers.js";

test.use({ storageState: { cookies: [], origins: [] } });

async function signIn(page: Page, name: string, secret: string) {
  await page.context().clearCookies();
  await page.goto(appUrl("/login"));
  await page.getByLabel("Nom d’utilisateur").fill(name);
  await page.getByLabel("Mot de passe", { exact: true }).fill(secret);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(
    page.getByRole("heading", { name: albumTitle(), exact: true }),
  ).toBeVisible();
}

test("an administrator creates, changes and deletes an account", async ({
  page,
}) => {
  const name = `new-${changingUsername(username(), test.info().retry)}`;
  const newPassword = "a-better-secret";
  const users = page.getByRole("list", { name: "Comptes" });
  const menu = () =>
    page.getByRole("button", { name: /^Menu du compte/ }).click();

  await signIn(page, ADMIN_USERNAME, password());
  await menu();
  await page.getByRole("link", { name: "Utilisateurs" }).click();
  await expect(users).toContainText(`${ADMIN_USERNAME} (vous)`);
  await page.getByLabel("Nom d’utilisateur").fill(name);
  await page.getByLabel("Mot de passe", { exact: true }).fill(password());
  await page.getByRole("button", { name: "Créer le compte" }).click();
  await expect(page.getByRole("status")).toHaveText("Le compte est créé.");
  await expectNoViolations(page);

  await users.getByRole("link", { name }).click();
  await page.getByLabel("Nouveau mot de passe").fill(newPassword);
  await page.getByRole("button", { name: "Changer le mot de passe" }).click();
  await expect(page.getByRole("status")).toHaveText(
    "Le mot de passe est changé.",
  );
  await expectNoViolations(page);
  const userUrl = new URL(page.url()).pathname;

  // The account works, but does not see the others.
  await signIn(page, name, newPassword);
  await menu();
  await expect(page.getByRole("link", { name: "Mon compte" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Utilisateurs" })).toHaveCount(0);
  expect((await page.goto(appUrl(usersPath())))?.status()).toBe(404);

  await signIn(page, ADMIN_USERNAME, password());
  await page.goto(appUrl(userUrl));
  await page.getByRole("button", { name: "Supprimer le compte" }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Supprimer le compte" })
    .click();
  await expect(page.getByRole("status")).toHaveText("Le compte est supprimé.");
  await expect(users).not.toContainText(name);
});
