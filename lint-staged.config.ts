import { defineConfig } from "lint-staged/config";

export default defineConfig({
  "**/*.{astro,css,js,json,md,svelte,ts}":
    "biome check --write --no-errors-on-unmatched",
});
