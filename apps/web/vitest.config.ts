import { getViteConfig } from "astro/config";
import { defineConfig } from "vitest/config";

export default getViteConfig(
  defineConfig({
    resolve: {
      alias: {
        "astro:env/server": new URL(
          "./test/helpers/astro-env.ts",
          import.meta.url,
        ).pathname,
      },
    },
    test: {
      include: ["test/**/*.test.ts"],
      environment: "node",
      fileParallelism: false,
      // Node cannot load the icons and fonts of the ui package itself.
      server: { deps: { inline: [/@tabler\/icons/, /@fontsource/] } },
    },
  }),
);
