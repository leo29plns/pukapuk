import { defineCommand, nothing } from "../../../cli/command.js";
import { ImportLibrary } from "../../application/library/import-library.js";

export const libraryImport = defineCommand({
  description: "Import the new files of the library",
  prepare: nothing,
  async execute(app) {
    const report = await app.get(ImportLibrary).execute();
    process.exitCode = report.failed > 0 ? 1 : 0;
    return `Library import: ${report.imported} imported, ${report.skipped} skipped, ${report.failed} failed`;
  },
});
