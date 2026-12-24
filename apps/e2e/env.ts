import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export interface E2EEnvironment {
  baseURL: string;
  username: string;
  password: string;
  albumSlug: string;
  albumTitle: string;
  fixtureDir: string;
  heicFixture: string;
  movFixture: string;
}

export const environmentPath = fileURLToPath(
  new URL("./test-results/e2e-env.json", import.meta.url),
);

export function readEnvironment(): E2EEnvironment {
  return JSON.parse(readFileSync(environmentPath, "utf8")) as E2EEnvironment;
}
