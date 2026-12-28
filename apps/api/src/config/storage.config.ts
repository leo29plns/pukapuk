import { join } from "node:path";

import { registerAs } from "@nestjs/config";

import { type Environment, envSchema } from "./env.schema.js";

function bucketOptions(env: Environment) {
  if (env.S3_BUCKET === undefined) {
    return null;
  }
  const { S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY } = env;
  if (S3_ACCESS_KEY_ID === undefined || S3_SECRET_ACCESS_KEY === undefined) {
    throw new Error(
      "S3_BUCKET needs S3_ACCESS_KEY_ID and S3_SECRET_ACCESS_KEY",
    );
  }
  return {
    bucket: env.S3_BUCKET,
    credentials: {
      accessKeyId: S3_ACCESS_KEY_ID,
      secretAccessKey: S3_SECRET_ACCESS_KEY,
    },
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
