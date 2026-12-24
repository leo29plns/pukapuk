import { defineConfig } from "lint-staged/config";

export default defineConfig({
  "**/*.{astro,css,js,json,md,ts}":
    "biome check --write --no-errors-on-unmatched",
});
