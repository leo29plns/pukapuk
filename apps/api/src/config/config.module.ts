import { ConfigModule } from "@nestjs/config";

import { appConfig } from "./app.config.js";
import { envSchema } from "./env.schema.js";
import { mediaConfig } from "./media.config.js";
import { storageConfig } from "./storage.config.js";
import { webConfig } from "./web.config.js";

export const configModule = ConfigModule.forRoot({
  isGlobal: true,
  cache: true,
  envFilePath: `.env.${process.env.NODE_ENV ?? "development"}`,
  validationSchema: envSchema,
  load: [appConfig, mediaConfig, storageConfig, webConfig],
});
