import node from "@astrojs/node";
import svelte from "@astrojs/svelte";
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
  integrations: [svelte()],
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
  // Addresses from before the site had several languages.
  redirects: {
    "/compte": "/account",
    "/utilisateurs": "/users",
    "/favoris": "/favourites",
    "/favoris/[...path]": "/favourites/[...path]",
    "/albums/[albumId]/carte": "/albums/[albumId]/map",
  },
  devToolbar: { enabled: false },
  security: {
    // WebRuntime refuses unknown hosts before a request reaches Astro.
    allowedDomains: [{}],
    // Replaces the policy of the API on the pages: only Astro knows the hashes
    // of the inline scripts that start the Svelte components.
    csp: {
      directives: [
        "default-src 'self'",
        "base-uri 'self'",
        "font-src 'self'",
        "form-action 'self'",
        "frame-ancestors 'self'",
        // The maps are drawn by OpenStreetMap.
        "img-src 'self' data: https://tile.openstreetmap.org",
        "object-src 'none'",
      ],
      scriptDirective: {
        resources: ["'self'", { resource: "'none'", kind: "attribute" }],
      },
      styleDirective: {
        resources: [
          "'self'",
          // Tiles set their place in the mosaic with a style attribute.
          { resource: "'unsafe-inline'", kind: "attribute" },
        ],
      },
    },
  },
  adapter: node({ mode: "middleware" }),
  build: { inlineStylesheets: "never" },
  server: {
    host: "127.0.0.1",
  },
  vite: {
    // The content security policy refuses inline scripts of this site.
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
