import { text } from "node:stream/consumers";

import { runCommand } from "../../cli/run-command.js";
import { CreateUser } from "../application/create-user.js";

await runCommand(
  async () => {
    const username = process.argv[2];
    if (username === undefined) {
      throw new Error("Usage: user:create <username> (password on stdin)");
    }
    const password = (await text(process.stdin)).replace(/\r?\n$/, "");
    return { username, password };
  },
  async (app, { username, password }) => {
    await app.get(CreateUser).execute(username, password);
    return `User ${username} created`;
  },
);
