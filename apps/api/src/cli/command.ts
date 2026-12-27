import type { INestApplicationContext } from "@nestjs/common";

/** One administration command, run by `puka <name>`. */
export interface Command<Input = unknown> {
  /** What follows the name of the command. */
  usage?: string;
  description: string;
  /**
   * Reads and validates the input before anything is opened. Returns undefined
   * when the arguments are wrong, which shows how to use the command.
   */
  prepare(
    args: readonly string[],
  ): Input | undefined | Promise<Input | undefined>;
  /** Returns the line to print. */
  execute(app: INestApplicationContext, input: Input): Promise<string>;
}

/** Keeps the type of the input between both steps, then forgets it. */
export function defineCommand<Input>(command: Command<Input>): Command {
  return command as Command;
}

/** For a command without arguments. */
export function nothing(args: readonly string[]): true | undefined {
  return args.length === 0 ? true : undefined;
}
