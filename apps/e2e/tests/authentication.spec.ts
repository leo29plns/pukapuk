import { expect, test } from "./fixtures.js";

import {
  albumPath,
  albumSlug,
  albumTitle,
  appUrl,
  password,
  username,
} from "./helpers.js";

test.use({
  javaScriptEnabled: false,
  storageState: { cookies: [], origins: [] },
});

test("redirects to login and returns to the requested album without JavaScript", async ({
  page,
}) => {
  const path = albumPath(albumSlug());
  await page.goto(appUrl(path));
  await page.waitForURL((url) => url.pathname === "/login");
  expect(new URL(page.url()).searchParams.get("next")).toBe(path);
  await expect(
    page.getByRole("heading", { name: "Espace privé" }),
  ).toBeVisible();

  await page
    .getByRole("textbox", { name: "Nom d’utilisateur" })
    .fill(username());
  await page.getByLabel("Mot de passe").fill(password());
  await Promise.all([
    page.waitForURL((url) => url.pathname === path),
    page.getByRole("button", { name: "Se connecter" }).click(),
  ]);
  await expect(
    page.getByRole("heading", { name: albumTitle(), exact: true }),
  ).toBeVisible();
});
