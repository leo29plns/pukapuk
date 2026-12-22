import { Module } from "@nestjs/common";

import { AppConfigModule } from "../config/config.module.js";
import { WebRuntime } from "./web-runtime.js";

@Module({
  imports: [AppConfigModule],
  providers: [WebRuntime],
  exports: [WebRuntime],
})
export class WebModule {}
