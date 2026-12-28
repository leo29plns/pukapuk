import svelte from "@astrojs/svelte";
import { defineConfig } from "astro/config";

// Only for the checks and the tests: the application compiles the components.
export default defineConfig({ integrations: [svelte()] });
