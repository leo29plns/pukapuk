import { usernameSchema } from "@pukapuk/shared";

import { defineCommand } from "../../cli/command.js";
import { readPassword } from "../../cli/read-password.js";
import { CreateUser } from "../application/create-user.js";

export const userCreate = defineCommand({
  usage: "<username>",
  description: "Create an account",
  async prepare([name, ...others]) {
    const username = usernameSchema.safeParse(name);
    return username.success && others.length === 0
      ? { username: username.data, password: await readPassword() }
      : undefined;
  },
  async execute(app, { username, password }) {
    await app.get(CreateUser).execute(username, password);
    return `User ${username} created`;
  },
});
