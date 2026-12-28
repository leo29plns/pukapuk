import { parseArgs } from "node:util";

import { usernameSchema } from "@pukapuk/contract/identity";

import { defineCommand } from "../../../cli/command.js";
import { readPassword } from "../../../cli/read-password.js";
import { CreateUser } from "../../application/create-user.js";

export const userCreate = defineCommand({
  usage: "<username> [--admin]",
  description: "Create an account",
  async prepare(args) {
    const { positionals, values } = parseArgs({
      args: [...args],
      allowPositionals: true,
      options: { admin: { type: "boolean", default: false } },
    });
    const username = usernameSchema.safeParse(positionals[0]);
    return username.success && positionals.length === 1
      ? {
          username: username.data,
          isAdmin: values.admin,
          password: await readPassword(),
        }
      : undefined;
  },
  async execute(app, { username, password, isAdmin }) {
    await app.get(CreateUser).execute(username, password, isAdmin);
    return `User ${username} created${isAdmin ? " as an administrator" : ""}`;
  },
});
