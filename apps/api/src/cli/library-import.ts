import "reflect-metadata";

import { NestFactory } from "@nestjs/core";

import { LibraryService } from "../library/library.service.js";
import { CliModule } from "./cli.module.js";

async function main(): Promise<void> {
  const app = await NestFactory.createApplicationContext(CliModule, {
    logger: false,
  });
  try {
    const report = await app.get(LibraryService).importLibrary();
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
  console.error(error instanceof Error ? error.message : "Unknown error");
  process.exitCode = 1;
});
