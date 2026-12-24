import "reflect-metadata";

import type { INestApplicationContext } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";

import { CoreModule } from "../core.module.js";
import { errorMessage } from "./error-message.js";

/**
 * Runs one administration command against the same modules as the server, and
 * turns a failure into a readable message and a non-zero exit code.
 *
 * @param prepare reads and validates the input before anything is opened.
 * @param execute returns the line to print.
 */
export async function runCommand<Input>(
  prepare: () => Input | Promise<Input>,
  execute: (app: INestApplicationContext, input: Input) => Promise<string>,
): Promise<void> {
  try {
    const input = await prepare();
    const app = await NestFactory.createApplicationContext(CoreModule, {
      logger: false,
    });
    try {
      console.log(await execute(app, input));
    } finally {
      await app.close();
    }
  } catch (error) {
    console.error(errorMessage(error));
    process.exitCode = 1;
  }
}
