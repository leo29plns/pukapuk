import "reflect-metadata";

import { NestFactory } from "@nestjs/core";

import { CliModule } from "../../cli/cli.module.js";
import { errorMessage } from "../../cli/error-message.js";
import { ImportLibrary } from "../application/import-library.js";

async function main(): Promise<void> {
  const app = await NestFactory.createApplicationContext(CliModule, {
    logger: false,
  });
  try {
    const report = await app.get(ImportLibrary).execute();
    console.log(
      `Library import: ${report.imported} imported, ${report.skipped} skipped, ${report.failed} failed`,
    );
    if (report.failed > 0) {
      process.exitCode = 1;
    }
  } finally {
    await app.close();
  }
}

main().catch((error: unknown) => {
  console.error(errorMessage(error));
  process.exitCode = 1;
});
