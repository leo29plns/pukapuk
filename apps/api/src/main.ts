import "reflect-metadata";

import { NestFactory } from "@nestjs/core";
import { NodeAdapter } from "@nestjs/platform-node";

import { AppModule } from "./app.module.js";
import { AppConfig } from "./config/app-config.js";

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, new NodeAdapter());
  app.enableShutdownHooks();
  const config = app.get(AppConfig);
  await app.listen(config.port, config.host);
}

await bootstrap();
