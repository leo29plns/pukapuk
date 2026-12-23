import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "sqlite",
  schema: [
    "./src/database/schema/identity.ts",
    "./src/database/schema/catalog.ts",
    "./src/database/schema/favorites.ts",
  ],
  out: "./src/database/migrations",
});
