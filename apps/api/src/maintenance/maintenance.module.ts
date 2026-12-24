import { Module } from "@nestjs/common";
import { ScheduleModule } from "@nestjs/schedule";

import { CatalogModule } from "../catalog/index.js";
import { TrashSchedule } from "./trash-schedule.js";

/** Recurring work of the server; administration commands never load it. */
@Module({
  imports: [ScheduleModule.forRoot(), CatalogModule],
  providers: [TrashSchedule],
})
export class MaintenanceModule {}
