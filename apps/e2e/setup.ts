import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { expect, test } from "@playwright/test";

import { readEnvironment } from "./env.ts";

const storageStatePath = fileURLToPath(
  new URL("./test-results/auth-state.json", import.meta.url),
);

test("authenticate and store the session state", async ({ request }) => {
  const environment = readEnvironment();
  const response = await request.post(
    new URL("/api/auth/login", environment.baseURL).href,
    {
      headers: { origin: environment.baseURL },
      data: { username: environment.username, password: environment.password },
    },
  );
  expect(response.status()).toBe(200);
  const pair = (response.headers()["set-cookie"] ?? "").split(";", 1)[0] ?? "";
  const separator = pair.indexOf("=");
  expect(separator).toBeGreaterThan(0);
  const state = {
    cookies: [
      {
        name: pair.slice(0, separator),
        value: pair.slice(separator + 1),
        domain: new URL(environment.baseURL).hostname,
        path: "/",
        expires: -1,
        httpOnly: true,
        secure: true,
        sameSite: "Lax" as const,
      },
    ],
    origins: [],
  };
  await mkdir(dirname(storageStatePath), { recursive: true });
  await writeFile(storageStatePath, JSON.stringify(state), { mode: 0o600 });
});
