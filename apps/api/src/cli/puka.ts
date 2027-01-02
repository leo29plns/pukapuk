import "reflect-metadata";

import { NestFactory } from "@nestjs/core";

import { libraryImport } from "../catalog/presentation/cli/library-import.cli.js";
import { libraryReprocess } from "../catalog/presentation/cli/library-reprocess.cli.js";
import { storageMigrate } from "../catalog/presentation/cli/storage-migrate.cli.js";
import { trashPurge } from "../catalog/presentation/cli/trash-purge.cli.js";
import { CoreModule } from "../core.module.js";
import { userAdmin } from "../identity/presentation/cli/user-admin.cli.js";
import { userCreate } from "../identity/presentation/cli/user-create.cli.js";
import { userPassword } from "../identity/presentation/cli/user-password.cli.js";
import { errorMessage } from "../kernel/error-message.js";
import type { Command } from "./command.js";

const commands = new Map<string, Command>([
  ["user:create", userCreate],
  ["user:password", userPassword],
  ["user:admin", userAdmin],
  ["library:import", libraryImport],
  ["library:reprocess", libraryReprocess],
  ["storage:migrate", storageMigrate],
  ["trash:purge", trashPurge],
]);

function synopsis(name: string, { usage }: Command): string {
  return usage === undefined ? name : `${name} ${usage}`;
}

function help(): string {
  const lines = [...commands].map(
    ([name, command]) =>
      [synopsis(name, command), command.description] as const,
  );
  const width = Math.max(...lines.map(([left]) => left.length));
  return [
    "Usage: puka <command>",
    "",
    ...lines.map(([left, right]) => `  ${left.padEnd(width)}  ${right}`),
  ].join("\n");
}

/**
 * Runs a command against the same modules as the server, and turns a failure
 * into a readable message and a non-zero exit code.
 */
async function run(
  name: string,
  command: Command,
  args: readonly string[],
): Promise<void> {
  const input = await command.prepare(args);
  if (input === undefined) {
    throw new Error(`Usage: puka ${synopsis(name, command)}`);
  }
  const app = await NestFactory.createApplicationContext(CoreModule, {
    logger: false,
    // Otherwise Nest exits by itself, without a word.
    abortOnError: false,
  });
  try {
    console.log(await command.execute(app, input));
  } finally {
    await app.close();
  }
}

const [name = "help", ...args] = process.argv.slice(2);
const command = commands.get(name);
if (command !== undefined) {
  try {
    await run(name, command, args);
  } catch (error) {
    console.error(errorMessage(error));
    process.exitCode = 1;
  }
} else if (["help", "--help", "-h"].includes(name)) {
  console.log(help());
} else {
  console.error(`Unknown command: ${name}\n\n${help()}`);
  process.exitCode = 1;
}
