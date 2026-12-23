import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  globalSetup: "./global-setup.ts",
  workers: 1,
  use: {
    ignoreHTTPSErrors: true,
    storageState: "test-results/auth-state.json",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "iPhone WebKit",
      use: { ...devices["iPhone 13"], browserName: "webkit" },
    },
    {
      name: "Android Chromium",
      use: { ...devices["Pixel 7"], browserName: "chromium" },
    },
    {
      name: "Desktop Chromium",
      use: {
        browserName: "chromium",
        viewport: { width: 1280, height: 720 },
      },
    },
  ],
});
