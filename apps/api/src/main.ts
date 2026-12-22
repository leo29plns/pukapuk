import "reflect-metadata";

import { Logger } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { NodeAdapter } from "@nestjs/platform-node";

import { AppModule } from "./app.module.js";
import { AppConfig } from "./config/app-config.js";
import { LibraryService } from "./library/library.service.js";
import { WebRuntime } from "./web/web-runtime.js";

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, new NodeAdapter());
  app.enableShutdownHooks();
  const config = app.get(AppConfig);
  if (config.isProduction) {
    await app.get(WebRuntime).mount(app);
  }
  await app.listen(config.port, config.host);
  const logger = new Logger("LibraryImport");
  void app
    .get(LibraryService)
    .importLibrary()
    .catch((error: unknown) => {
      logger.error(
        error instanceof Error ? error.message : "Unknown import error",
      );
    });
}

await bootstrap();
