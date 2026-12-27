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
  slowFixture: string;
}

/** Each browser has its own account, so that they can run side by side. */
export const browsers = {
  "iPhone WebKit": "iphone",
  "Android Chromium": "android",
  "Desktop Chromium": "desktop",
} as const;

/** WebKit for Linux sometimes hangs or closes; the report calls it flaky. */
export const WEBKIT_RETRIES = 1;

/**
 * Account whose password changes, which signs out its other sessions. Each
 * attempt has its own, with the first password.
 */
export function changingUsername(username: string, attempt: number): string {
  return `${username}-password-${attempt}`;
}

/** Manages the accounts; the others cannot. */
export const ADMIN_USERNAME = "admin";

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
