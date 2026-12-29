import { defineCommand } from "../../../cli/command.js";
import { PurgeTrash } from "../../application/library/purge-trash.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const DEFAULT_AGE_DAYS = 30;

export const trashPurge = defineCommand({
  usage: "[days]",
  description: `Empty the trash, ${DEFAULT_AGE_DAYS} days after a deletion by default`,
  prepare([age, ...others]) {
    const days = Number(age ?? DEFAULT_AGE_DAYS);
    return Number.isFinite(days) && days > 0 && others.length === 0
      ? days
      : undefined;
  },
  async execute(app, days) {
    const { purged } = await app.get(PurgeTrash).execute(days * DAY_MS);
    return `Trash purge: ${purged} removed (older than ${days} days)`;
  },
});
