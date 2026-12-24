import { Module } from "@nestjs/common";
import { APP_FILTER, APP_GUARD } from "@nestjs/core";

import { CoreModule } from "./core.module.js";
import { HealthModule } from "./health/health.module.js";
import { DomainExceptionFilter } from "./http/domain-exception.filter.js";
import { OriginGuard } from "./http/origin.guard.js";
import { WebModule } from "./web/web.module.js";

@Module({
  imports: [CoreModule, WebModule, HealthModule],
  providers: [
    { provide: APP_GUARD, useClass: OriginGuard },
    { provide: APP_FILTER, useClass: DomainExceptionFilter },
  ],
})
export class AppModule {}
