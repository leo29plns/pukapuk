import { Module } from "@nestjs/common";

import { WebRuntime } from "./web-runtime.js";

@Module({
  providers: [WebRuntime],
  exports: [WebRuntime],
})
export class WebModule {}
