import { Module } from "@nestjs/common";
import { APP_FILTER } from "@nestjs/core";

import { CoreModule } from "./core.module.js";
import { HealthModule } from "./health/health.module.js";
import { DomainExceptionFilter } from "./http/domain-exception.filter.js";
import { MaintenanceModule } from "./maintenance/maintenance.module.js";
import { WebModule } from "./web/web.module.js";

@Module({
  imports: [CoreModule, WebModule, HealthModule, MaintenanceModule],
  providers: [{ provide: APP_FILTER, useClass: DomainExceptionFilter }],
})
export class AppModule {}
