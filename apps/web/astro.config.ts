import node from "@astrojs/node";
import { defineConfig, envField } from "astro/config";
import { loadEnv } from "vite";

import { resolveApiOrigin } from "./src/shared/api/origin.js";

const env = loadEnv(process.env.NODE_ENV ?? "development", process.cwd(), "");
const apiOrigin = resolveApiOrigin({
  API_ORIGIN: process.env.API_ORIGIN ?? env.API_ORIGIN,
  PORT: process.env.PORT ?? env.PORT,
});

export default defineConfig({
  output: "server",
  env: {
    schema: {
      API_ORIGIN: envField.string({
        context: "server",
        access: "secret",
        optional: true,
      }),
      PORT: envField.number({
        context: "server",
        access: "secret",
        optional: true,
      }),
    },
    validateSecrets: true,
  },
  session: false,
  devToolbar: { enabled: false },
  // WebRuntime refuses unknown hosts before a request reaches Astro.
  security: { allowedDomains: [{}] },
  adapter: node({ mode: "middleware" }),
  build: { inlineStylesheets: "never" },
  server: {
    host: "127.0.0.1",
  },
  vite: {
    // The content security policy refuses inline scripts.
    build: { assetsInlineLimit: 0 },
    server: {
      proxy: {
        "/api": {
          target: apiOrigin,
          changeOrigin: false,
          xfwd: false,
        },
      },
    },
  },
});
