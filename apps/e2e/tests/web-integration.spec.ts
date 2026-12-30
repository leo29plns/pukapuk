import { expect, test } from "./fixtures.js";

import { appUrl } from "./helpers.js";

test.use({ storageState: { cookies: [], origins: [] } });

test("serves SSR pages and static assets while leaving API routes to Nest", async ({
  request,
}) => {
  const login = await request.get(appUrl("/login"));
  expect(login.status()).toBe(200);
  expect(login.headers()["content-type"]).toContain("text/html");
  const html = await login.text();
  expect(html).toContain('method="post" action="/session"');
  expect(html).not.toContain("<style");

  const assetPath = html.match(/(?:src|href)="(\/_astro\/[^"]+)"/)?.[1];
  expect(assetPath).toBeDefined();
  const asset = await request.get(appUrl(assetPath ?? ""));
  expect(asset.status()).toBe(200);

  const health = await request.get(appUrl("/api/health"));
  expect(health.status()).toBe(200);
  expect(await health.json()).toMatchObject({
    details: { database: { status: "up" } },
  });

  const missingApi = await request.get(appUrl("/api/missing"));
  expect(missingApi.status()).toBe(404);
  expect(missingApi.headers()["content-type"]).toContain("application/json");
});

test("rejects untrusted hosts and cross-origin form posts", async ({
  request,
}) => {
  const invalidHost = await request.get(appUrl("/login"), {
    headers: { host: "attacker.example" },
  });
  expect(invalidHost.status()).toBe(403);

  const crossOrigin = await request.post(appUrl("/session"), {
    headers: { origin: "https://attacker.example" },
    form: { action: "logout", next: "/" },
    maxRedirects: 0,
  });
  expect(crossOrigin.status()).toBe(403);
});
