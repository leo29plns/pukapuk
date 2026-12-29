import { fileURLToPath } from "node:url";

import { svelte } from "@sveltejs/vite-plugin-svelte";
import { defineConfig } from "vitest/config";

/**
 * Histoire lists the stories in Node, with a simulated page. Svelte would take
 * its server version of this file there, and never prepare that page.
 */
const browserStart = {
  "svelte/internal/init-operations": fileURLToPath(
    new URL(
      "node_modules/svelte/src/internal/init-operations.js",
      import.meta.url,
    ),
  ),
};

export default defineConfig({
  // There is no other configuration of Svelte to look for.
  plugins: [svelte({ configFile: false })],
  // Vite sends a style as CSS or as JavaScript from one address. Without this,
  // Firefox keeps the wrong one, and the controls of Histoire lose their style.
  server: { headers: { Vary: "Origin, Accept" } },
  resolve: { alias: process.env.HISTOIRE ? browserStart : {} },
  test: {
    include: ["test/**/*.test.ts"],
    environment: "node",
  },
});
