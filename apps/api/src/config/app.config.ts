import { registerAs } from "@nestjs/config";

import { envSchema } from "./env.schema.js";

export const appConfig = registerAs("app", () => {
  const env = envSchema.parse(process.env);
  return {
    port: env.PORT,
    host: env.HOST,
    nodeEnv: env.NODE_ENV,
    isProduction: env.NODE_ENV === "production",
  };
});
