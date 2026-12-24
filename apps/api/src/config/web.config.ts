import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { registerAs } from "@nestjs/config";

import { envSchema } from "./env.schema.js";

/** The pages call the API, and the image checks its health, from the inside. */
const LOOPBACK_HOSTS = ["127.0.0.1", "localhost"];

export const webConfig = registerAs("web", () => {
  const env = envSchema.parse(process.env);
  return {
    distDir:
      env.WEB_DIST_DIR ??
      resolve(dirname(fileURLToPath(import.meta.url)), "../../../web/dist"),
    allowedHosts: [
      ...LOOPBACK_HOSTS,
      ...env.WEB_ALLOWED_HOSTS.split(",")
        .map((host) => host.trim())
        .filter((host) => host.length > 0),
    ],
    trustProxy: env.TRUST_PROXY,
  };
});
