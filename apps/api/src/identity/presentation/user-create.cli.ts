import "reflect-metadata";

import { NestFactory } from "@nestjs/core";

import { CliModule } from "../../cli/cli.module.js";
import { errorMessage } from "../../cli/error-message.js";
import { CreateUser } from "../application/create-user.js";

const stripTrailingLineEnding = (value: string): string => {
  const withoutLf = value.endsWith("\n") ? value.slice(0, -1) : value;
  return withoutLf.endsWith("\r") ? withoutLf.slice(0, -1) : withoutLf;
};

export async function readPassword(
  input: NodeJS.ReadableStream,
): Promise<string> {
  let password = "";
  for await (const chunk of input) {
    password += chunk.toString();
  }
  return stripTrailingLineEnding(password);
}

async function main(): Promise<void> {
  const username = process.argv[2];
  if (username === undefined) {
    throw new Error("Usage: user:create <username> (password on stdin)");
  }

  const password = await readPassword(process.stdin);
  const app = await NestFactory.createApplicationContext(CliModule, {
    logger: false,
  });
  try {
    await app.get(CreateUser).execute(username, password);
    console.log(`User ${username} created`);
  } finally {
    await app.close();
  }
}

main().catch((error: unknown) => {
  console.error(errorMessage(error));
  process.exitCode = 1;
});
