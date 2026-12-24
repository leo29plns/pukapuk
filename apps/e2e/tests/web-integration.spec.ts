import { rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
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

test("optimizes local images through the Astro image endpoint", async ({
  request,
}) => {
  const imagePath = fileURLToPath(
    new URL("../../web/dist/client/__image-test.png", import.meta.url),
  );
  await sharp({
    create: {
      width: 120,
      height: 80,
      channels: 3,
      background: { r: 0, g: 122, b: 255 },
    },
  })
    .png()
    .toFile(imagePath);

  try {
    const response = await request.get(
      appUrl("/_image?href=/__image-test.png&w=64&f=png"),
    );
    const body = await response.body();
    expect(response.status(), body.toString()).toBe(200);
    expect(response.headers()["content-type"]).toBe("image/png");
    const metadata = await sharp(body).metadata();
    expect(metadata.format).toBe("png");
    expect(metadata.width).toBe(64);
  } finally {
    await rm(imagePath, { force: true });
  }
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
