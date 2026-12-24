import { join } from "node:path";

import { registerAs } from "@nestjs/config";

import { envSchema } from "./env.schema.js";

export const storageConfig = registerAs("storage", () => {
  const env = envSchema.parse(process.env);
  return {
    dataDir: env.DATA_DIR,
    databaseFilename: join(env.DATA_DIR, "db", "gallery.sqlite"),
    maxUploadBytes: env.MAX_UPLOAD_BYTES,
    trashRetentionDays: env.TRASH_RETENTION_DAYS,
  };
});
