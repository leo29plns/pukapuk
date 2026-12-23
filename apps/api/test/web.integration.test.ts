import { rm } from "node:fs/promises";
import { get as httpGet } from "node:http";
import { fileURLToPath } from "node:url";

import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { WebRuntime } from "../src/web/web-runtime.js";
import {
  createTestApplication,
  type TestApplication,
} from "./helpers/test-application.js";

const password = "correct-horse";

describe("Astro SSR integration", () => {
  let application: TestApplication;
  let previousApiOrigin: string | undefined;

  beforeEach(async () => {
    previousApiOrigin = process.env.API_ORIGIN;
    application = await createTestApplication(
      ":memory:",
      "/data",
      async (app) => {
        await app.get(WebRuntime).mount(app);
      },
    );
    process.env.API_ORIGIN = application.baseUrl;
    await application.users.createUser("alice", password);
  });

  afterEach(async () => {
    await application?.app.close();
    if (previousApiOrigin === undefined) {
      delete process.env.API_ORIGIN;
    } else {
      process.env.API_ORIGIN = previousApiOrigin;
    }
  });

  it("serves SSR pages and static assets while leaving API routes to Nest", async () => {
    const login = await fetch(`${application.baseUrl}/login`);
    expect(login.status).toBe(200);
    expect(login.headers.get("content-type")).toContain("text/html");
    const html = await login.text();
    expect(html).toContain('method="post" action="/session"');
    expect(html).not.toContain("<style");

    const assetPath = html.match(/(?:src|href)="(\/_astro\/[^"]+)"/)?.[1];
    expect(assetPath).toBeDefined();
    const asset = await fetch(new URL(assetPath ?? "", application.baseUrl));
    expect(asset.status).toBe(200);

    const health = await fetch(`${application.baseUrl}/api/health`);
    expect(health.status).toBe(200);
    expect(await health.json()).toEqual({ status: "ok" });

    const missingApi = await fetch(`${application.baseUrl}/api/missing`);
    expect(missingApi.status).toBe(404);
    expect(missingApi.headers.get("content-type")).toContain(
      "application/json",
    );
  });

  it("optimizes local images through the Astro image endpoint", async () => {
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
      const response = await fetch(
        `${application.baseUrl}/_image?href=/__image-test.png&w=64&f=png`,
      );
      const body = Buffer.from(await response.arrayBuffer());
      expect(response.status, body.toString()).toBe(200);
      expect(response.headers.get("content-type")).toBe("image/png");
      const metadata = await sharp(body).metadata();
      expect(metadata.format).toBe("png");
      expect(metadata.width).toBe(64);
    } finally {
      await rm(imagePath, { force: true });
    }
  });

  it("logs in through the native Astro endpoint on the same port", async () => {
    const response = await fetch(`${application.baseUrl}/session`, {
      method: "POST",
      headers: {
        "content-type": "application/x-www-form-urlencoded",
        origin: application.baseUrl,
        "x-forwarded-host": "attacker.example",
      },
      body: new URLSearchParams({
        action: "login",
        next: "/",
        username: "alice",
        password,
      }),
      redirect: "manual",
    });
    const responseText = await response.text();
    expect(response.status, responseText).toBe(303);
    expect(response.headers.get("location")).toBe("/");
    const cookie = response.headers.get("set-cookie")?.split(";")[0];
    expect(cookie).toBeDefined();

    const albums = await fetch(`${application.baseUrl}/`, {
      headers: { cookie: cookie ?? "" },
    });
    expect(albums.status).toBe(200);
    expect(await albums.text()).toContain("Albums");
  });

  it("rejects untrusted hosts and cross-origin form posts", async () => {
    const invalidHostStatus = await new Promise<number>((resolve, reject) => {
      const request = httpGet(
        `${application.baseUrl}/login`,
        { headers: { host: "attacker.example" } },
        (response) => {
          response.resume();
          response.on("end", () => resolve(response.statusCode ?? 0));
        },
      );
      request.on("error", reject);
    });
    expect(invalidHostStatus).toBe(403);

    const crossOrigin = await fetch(`${application.baseUrl}/session`, {
      method: "POST",
      headers: {
        "content-type": "application/x-www-form-urlencoded",
        origin: "https://attacker.example",
      },
      body: new URLSearchParams({ action: "logout", next: "/" }),
    });
    expect(crossOrigin.status).toBe(403);
  });
});
