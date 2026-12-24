import { Public } from "@nestjs/authentication";
import { Controller, Get, Inject } from "@nestjs/common";
import type { ConfigType } from "@nestjs/config";
import {
  DiskHealthIndicator,
  HealthCheck,
  type HealthCheckResult,
  HealthCheckService,
  HealthIndicatorService,
} from "@nestjs/terminus";
import { sql } from "drizzle-orm";

import { storageConfig } from "../config/storage.config.js";
import { DatabaseTransactionHost } from "../database/transaction-host.js";

const NEARLY_FULL = 0.95;

@Controller("api/health")
export class HealthController {
  constructor(
    @Inject(storageConfig.KEY)
    private readonly config: ConfigType<typeof storageConfig>,
    private readonly txHost: DatabaseTransactionHost,
    private readonly health: HealthCheckService,
    private readonly indicators: HealthIndicatorService,
    private readonly disk: DiskHealthIndicator,
  ) {}

  /** Answers 503 when the database cannot be read. */
  @Public()
  @Get()
  @HealthCheck()
  check(): Promise<HealthCheckResult> {
    return this.health.check([
      this.indicators.check("database").attempt(() => {
        this.txHost.tx.run(sql`select 1 from users limit 1`);
      }),
      // A nearly full disk is a warning: restarting would not free any space.
      this.disk
        .checkStorage("storage", {
          path: this.config.dataDir,
          thresholdPercent: NEARLY_FULL,
        })
        .degradedOnFailure(),
    ]);
  }
}
