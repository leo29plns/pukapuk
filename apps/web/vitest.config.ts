import { getViteConfig } from "astro/config";
import { defineConfig } from "vitest/config";

export default getViteConfig(
  defineConfig({
    test: {
      include: ["test/**/*.test.ts"],
      environment: "node",
      fileParallelism: false,
    },
  }),
);
