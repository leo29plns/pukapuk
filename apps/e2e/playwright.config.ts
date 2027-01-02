import { defineConfig, devices } from "@playwright/test";

import { browsers, storageStatePath, WEBKIT_RETRIES } from "./env.ts";

const signedIn = (browser: keyof typeof browsers) => ({
  storageState: storageStatePath(browsers[browser]),
});

export default defineConfig({
  webServer: {
    command: "node server.ts",
    url: "https://localhost:3188/api/health",
    ignoreHTTPSErrors: true,
    timeout: 120_000,
    reuseExistingServer: false,
  },
  workers: 4,
  testIgnore: "visual/**",
  use: {
    ignoreHTTPSErrors: true,
    // Some tests ask for another language.
    locale: "fr-FR",
  },
  projects: [
    {
      name: "setup",
      testMatch: /setup\.ts/,
    },
    {
      name: "iPhone WebKit",
      use: {
        ...devices["iPhone 12 Mini"],
        browserName: "webkit",
        ...signedIn("iPhone WebKit"),
      },
      dependencies: ["setup"],
      retries: WEBKIT_RETRIES,
    },
    {
      name: "Android Chromium",
      use: {
        ...devices["Pixel 7"],
        browserName: "chromium",
        ...signedIn("Android Chromium"),
      },
      dependencies: ["setup"],
    },
    {
      name: "Desktop Chromium",
      use: { browserName: "chromium", ...signedIn("Desktop Chromium") },
      dependencies: ["setup"],
    },
  ],
});
