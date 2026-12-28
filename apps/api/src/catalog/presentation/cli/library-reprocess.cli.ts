import { defineCommand, nothing } from "../../../cli/command.js";
import { ReprocessLibrary } from "../../application/library/reprocess-library.js";

export const libraryReprocess = defineCommand({
  description: "Convert every photo and video again",
  prepare: nothing,
  async execute(app) {
    const report = await app.get(ReprocessLibrary).execute();
    process.exitCode = report.failed > 0 ? 1 : 0;
    return `Library reprocess: ${report.processed} processed, ${report.failed} failed`;
  },
});
