import { join } from "node:path";

import { registerAs } from "@nestjs/config";

import { type Environment, envSchema } from "./env.schema.js";

/** The keys come from AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY. */
function bucketOptions(env: Environment) {
  if (env.S3_BUCKET === undefined) {
    return null;
  }
  return {
    bucket: env.S3_BUCKET,
    ...(env.S3_REGION === undefined ? {} : { region: env.S3_REGION }),
    // Other services rarely have one host name per bucket.
    ...(env.S3_ENDPOINT === undefined
      ? {}
      : { endpoint: env.S3_ENDPOINT, forcePathStyle: true }),
  };
}

export const storageConfig = registerAs("storage", () => {
  const env = envSchema.parse(process.env);
  return {
    dataDir: env.DATA_DIR,
    databaseFilename: join(env.DATA_DIR, "db", "gallery.sqlite"),
    maxUploadBytes: env.MAX_UPLOAD_BYTES,
    trashRetentionDays: env.TRASH_RETENTION_DAYS,
    s3: bucketOptions(env),
  };
});
