import type { ConfigType } from "@nestjs/config";
import { describe, expect, it, vi } from "vitest";

import type { PurgeTrash } from "../../src/catalog/index.js";
import type { storageConfig } from "../../src/config/storage.config.js";
import { TrashSchedule } from "../../src/maintenance/trash-schedule.js";

function schedule(trashRetentionDays: number | undefined) {
  const execute = vi.fn().mockResolvedValue({ purged: 0 });
  return {
    execute,
    trash: new TrashSchedule(
      { trashRetentionDays } as ConfigType<typeof storageConfig>,
      { execute } as unknown as PurgeTrash,
    ),
  };
}

describe("TrashSchedule", () => {
  it("never deletes anything without a configured retention", async () => {
    const { trash, execute } = schedule(undefined);
    await trash.purge();
    expect(execute).not.toHaveBeenCalled();
  });

  it("purges what is older than the retention", async () => {
    const { trash, execute } = schedule(2);
    await trash.purge();
    expect(execute).toHaveBeenCalledWith(2 * 24 * 60 * 60 * 1000);
  });
});
