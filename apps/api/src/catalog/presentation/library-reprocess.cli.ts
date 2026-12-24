import { runCommand } from "../../cli/run-command.js";
import { ReprocessLibrary } from "../application/reprocess-library.js";

await runCommand(
  () => undefined,
  async (app) => {
    const report = await app.get(ReprocessLibrary).execute();
    process.exitCode = report.failed > 0 ? 1 : 0;
    return `Library reprocess: ${report.processed} processed, ${report.failed} failed`;
  },
);
