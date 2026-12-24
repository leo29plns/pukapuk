import { defineConfig, devices } from "@playwright/test";

const storageState = "test-results/auth-state.json";

export default defineConfig({
  webServer: {
    command: "node server.ts",
    url: "https://localhost:3188/api/health",
    ignoreHTTPSErrors: true,
    timeout: 120_000,
    reuseExistingServer: false,
  },
  workers: 1,
  use: {
    ignoreHTTPSErrors: true,
    storageState,
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "setup",
      testMatch: /setup\.ts/,
      use: { storageState: { cookies: [], origins: [] } },
    },
    {
      name: "iPhone WebKit",
      use: { ...devices["iPhone 13"], browserName: "webkit" },
      dependencies: ["setup"],
    },
    {
      name: "Android Chromium",
      use: { ...devices["Pixel 7"], browserName: "chromium" },
      dependencies: ["setup"],
    },
    {
      name: "Desktop Chromium",
      use: { browserName: "chromium" },
      dependencies: ["setup"],
    },
  ],
});
