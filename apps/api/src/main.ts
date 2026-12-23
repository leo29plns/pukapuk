import "reflect-metadata";

import { Logger } from "@nestjs/common";
import type { ConfigType } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import { NodeAdapter } from "@nestjs/platform-node";

import { AppModule } from "./app.module.js";
import { ImportLibrary } from "./catalog/application/import-library.js";
import { errorMessage } from "./cli/error-message.js";
import { appConfig } from "./config/app.config.js";
import { WebRuntime } from "./web/web-runtime.js";

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, new NodeAdapter());
  app.enableShutdownHooks();
  const config = app.get<ConfigType<typeof appConfig>>(appConfig.KEY);
  if (config.isProduction) {
    await app.get(WebRuntime).mount(app);
  }
  await app.listen(config.port, config.host);
  const logger = new Logger("LibraryImport");
  void app
    .get(ImportLibrary)
    .execute()
    .catch((error: unknown) => {
      logger.error(errorMessage(error));
    });
}

await bootstrap();
