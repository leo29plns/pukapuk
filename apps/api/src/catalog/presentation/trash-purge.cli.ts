import "reflect-metadata";

import { NestFactory } from "@nestjs/core";

import { CliModule } from "../../cli/cli.module.js";
import { errorMessage } from "../../cli/error-message.js";
import { PurgeTrash } from "../application/purge-trash.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const DEFAULT_AGE_DAYS = 30;

function readAgeDays(argument: string | undefined): number {
  if (argument === undefined) {
    return DEFAULT_AGE_DAYS;
  }
  const days = Number(argument);
  if (!Number.isFinite(days) || days <= 0) {
    throw new Error("Usage: trash:purge [age in days, default 30]");
  }
  return days;
}

async function main(): Promise<void> {
  const ageDays = readAgeDays(process.argv[2]);
  const app = await NestFactory.createApplicationContext(CliModule, {
    logger: false,
  });
  try {
    const report = await app.get(PurgeTrash).execute(ageDays * DAY_MS);
    console.log(
      `Trash purge: ${report.purged} removed (older than ${ageDays} days)`,
    );
  } finally {
    await app.close();
  }
}

main().catch((error: unknown) => {
  console.error(errorMessage(error));
  process.exitCode = 1;
});
