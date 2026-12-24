import "reflect-metadata";

import { Logger } from "@nestjs/common";
import type { ConfigType } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import { NodeAdapter } from "@nestjs/platform-node";

import { AppModule } from "./app.module.js";
import { StartLibrary } from "./catalog/index.js";
import { errorMessage } from "./cli/error-message.js";
import { appConfig } from "./config/app.config.js";
import { protect } from "./http/protect.js";
import { WebRuntime } from "./web/web-runtime.js";

const app = await NestFactory.create(AppModule, new NodeAdapter());
protect(app);
app.enableShutdownHooks();
const config = app.get<ConfigType<typeof appConfig>>(appConfig.KEY);
if (config.isProduction) {
  await app.get(WebRuntime).mount(app);
}
await app.listen(config.port, config.host);

// The gallery stays usable while the library catches up in the background.
app
  .get(StartLibrary)
  .execute()
  .catch((error: unknown) => {
    new Logger("StartLibrary").error(errorMessage(error));
  });
