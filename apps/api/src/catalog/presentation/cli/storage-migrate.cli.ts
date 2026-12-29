import { defineCommand } from "../../../cli/command.js";
import { LibraryMigration } from "../../domain/ports/library-migration.js";

const REMOVE_LOCAL = "--remove-local";

export const storageMigrate = defineCommand({
  usage: `[${REMOVE_LOCAL}]`,
  description: "Copy the files of the data volume to the S3 bucket",
  prepare(args) {
    return args.every((arg) => arg === REMOVE_LOCAL)
      ? { removeLocal: args.length > 0 }
      : undefined;
  },
  async execute(app, { removeLocal }) {
    const report = await app.get(LibraryMigration).migrate({
      removeLocal,
      onMessage: (message) => console.log(message),
    });
    process.exitCode = report.failed > 0 ? 1 : 0;
    return `Storage migration: ${report.copied} copied, ${report.kept} already there, ${report.removed} removed from the volume, ${report.failed} failed`;
  },
});
