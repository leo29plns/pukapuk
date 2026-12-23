import node from "@astrojs/node";
import { defineConfig } from "astro/config";

export default defineConfig({
  output: "server",
  session: false,
  devToolbar: { enabled: false },
  security: { allowedDomains: [{}] },
  adapter: node({ mode: "middleware" }),
  build: { inlineStylesheets: "never" },
  server: {
    host: "127.0.0.1",
    port: 4321,
  },
  vite: {
    server: {
      proxy: {
        "/api": {
          target: "http://127.0.0.1:3000",
          changeOrigin: false,
          xfwd: false,
        },
      },
    },
  },
});
