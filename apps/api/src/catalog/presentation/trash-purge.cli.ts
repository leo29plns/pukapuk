import { runCommand } from "../../cli/run-command.js";
import { PurgeTrash } from "../application/purge-trash.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const DEFAULT_AGE_DAYS = 30;

await runCommand(
  () => {
    const days = Number(process.argv[2] ?? DEFAULT_AGE_DAYS);
    if (!Number.isFinite(days) || days <= 0) {
      throw new Error("Usage: trash:purge [age in days, default 30]");
    }
    return days;
  },
  async (app, days) => {
    const { purged } = await app.get(PurgeTrash).execute(days * DAY_MS);
    return `Trash purge: ${purged} removed (older than ${days} days)`;
  },
);
