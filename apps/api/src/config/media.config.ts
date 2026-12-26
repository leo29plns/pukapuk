import { registerAs } from "@nestjs/config";

import { envSchema } from "./env.schema.js";

export const mediaConfig = registerAs("media", () => {
  const env = envSchema.parse(process.env);
  return { conversionThreads: env.CONVERSION_THREADS };
});
