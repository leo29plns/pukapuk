import { HstSvelte } from "@histoire/plugin-svelte";
import { defineConfig } from "histoire";

export default defineConfig({
  plugins: [HstSvelte()],
  setupFile: { browser: "/src/histoire.setup.ts" },
  theme: { title: "Pukapuk UI" },
  // The width of a phone, as the site is made for it first.
  defaultStoryProps: {
    layout: { type: "grid", width: 390, height: 360, padding: 24 },
  },
  // Nothing leaves the computer, and no other server starts.
  marketplace: { refreshOfficialCatalog: false },
  mcp: false,
});
