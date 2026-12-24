import { runCommand } from "../../cli/run-command.js";
import { ImportLibrary } from "../application/import-library.js";

await runCommand(
  () => undefined,
  async (app) => {
    const report = await app.get(ImportLibrary).execute();
    process.exitCode = report.failed > 0 ? 1 : 0;
    return `Library import: ${report.imported} imported, ${report.skipped} skipped, ${report.failed} failed`;
  },
);
