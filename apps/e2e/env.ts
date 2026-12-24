import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export interface E2EEnvironment {
  baseURL: string;
  password: string;
  albumId: string;
  albumTitle: string;
  fixtureDir: string;
  heicFixture: string;
  movFixture: string;
}

/** Each browser has its own account, so that they can run side by side. */
export const browsers = {
  "iPhone WebKit": "iphone",
  "Android Chromium": "android",
  "Desktop Chromium": "desktop",
} as const;

/** Account whose password changes, which signs out its other sessions. */
export function changingUsername(username: string): string {
  return `${username}-password`;
}

export function storageStatePath(username: string): string {
  return fileURLToPath(
    new URL(`./test-results/auth-${username}.json`, import.meta.url),
  );
}

export const environmentPath = fileURLToPath(
  new URL("./test-results/e2e-env.json", import.meta.url),
);

export function readEnvironment(): E2EEnvironment {
  return JSON.parse(readFileSync(environmentPath, "utf8")) as E2EEnvironment;
}
