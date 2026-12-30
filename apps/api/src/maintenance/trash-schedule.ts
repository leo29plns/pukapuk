import { Inject, Injectable, Logger } from "@nestjs/common";
import type { ConfigType } from "@nestjs/config";
import { Cron, CronExpression } from "@nestjs/schedule";

import { PurgeTrash } from "../catalog/index.js";
import { storageConfig } from "../config/storage.config.js";
import { errorMessage } from "../kernel/error-message.js";

const DAY_MS = 24 * 60 * 60 * 1000;

/** Empties the trash every night, only when a retention is configured. */
@Injectable()
export class TrashSchedule {
  private readonly logger = new Logger(TrashSchedule.name);

  constructor(
    @Inject(storageConfig.KEY)
    private readonly config: ConfigType<typeof storageConfig>,
    private readonly purgeTrash: PurgeTrash,
  ) {}

  @Cron(CronExpression.EVERY_DAY_AT_4AM)
  async purge(): Promise<void> {
    const days = this.config.trashRetentionDays;
    if (days === undefined) {
      return;
    }
    try {
      const { purged } = await this.purgeTrash.execute(days * DAY_MS);
      this.logger.log(`Trash purge: ${purged} removed`);
    } catch (error) {
      this.logger.error(`Trash purge failed: ${errorMessage(error)}`);
    }
  }
}
