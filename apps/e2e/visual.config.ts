import { defineConfig, devices } from "@playwright/test";

import journeys from "./playwright.config.ts";

const bookURL = "http://localhost:3189";
const pages = ["iPhone WebKit", "Desktop Chromium"];

/**
 * Compares the components and the pages with their reference images. It has its
 * own server, as the journeys change the albums. The images come from the
 * container of the CI: another computer draws the text differently.
 */
export default defineConfig({
  ...journeys,
  testIgnore: [],
  fullyParallel: true,
  snapshotPathTemplate: "visual/references/{projectName}/{arg}{ext}",
  expect: { toHaveScreenshot: { threshold: 0.1 } },
  use: { ...journeys.use, locale: "fr-FR", timezoneId: "Europe/Paris" },
  webServer: [
    ...[journeys.webServer ?? []].flat(),
    {
      command: `pnpm --dir ../../packages/ui exec vite preview --outDir .histoire/dist --port ${new URL(bookURL).port} --strictPort`,
      url: bookURL,
      reuseExistingServer: false,
    },
  ],
  projects: [
    ...(journeys.projects ?? []).flatMap((project) => {
      const { name = "" } = project;
      if (pages.includes(name)) {
        return { ...project, testMatch: /pages\.spec\.ts/ };
      }
      return name === "setup" ? project : [];
    }),
    {
      name: "Components",
      testMatch: /components\.spec\.ts/,
      use: { ...devices["Desktop Chrome"], baseURL: bookURL },
    },
  ],
});
