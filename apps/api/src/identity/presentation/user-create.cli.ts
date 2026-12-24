import { usernameSchema } from "@pukapuk/shared";

import { readPassword } from "../../cli/read-password.js";
import { runCommand } from "../../cli/run-command.js";
import { CreateUser } from "../application/create-user.js";

await runCommand(
  async () => {
    const username = usernameSchema.safeParse(process.argv[2]);
    if (!username.success) {
      throw new Error("Usage: user:create <username>");
    }
    return { username: username.data, password: await readPassword() };
  },
  async (app, { username, password }) => {
    await app.get(CreateUser).execute(username, password);
    return `User ${username} created`;
  },
);
