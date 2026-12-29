import { parseArgs } from "node:util";

import { usernameSchema } from "@pukapuk/contract/identity";

import { defineCommand } from "../../../cli/command.js";
import { SetAdmin } from "../../application/set-admin.js";

export const userAdmin = defineCommand({
  usage: "<username> [--revoke]",
  description: "Let someone manage the accounts, or no longer",
  prepare(args) {
    const { positionals, values } = parseArgs({
      args: [...args],
      allowPositionals: true,
      options: { revoke: { type: "boolean", default: false } },
    });
    const username = usernameSchema.safeParse(positionals[0]);
    return username.success && positionals.length === 1
      ? { username: username.data, isAdmin: !values.revoke }
      : undefined;
  },
  execute(app, { username, isAdmin }) {
    app.get(SetAdmin).execute(username, isAdmin);
    return Promise.resolve(
      `${username} is ${isAdmin ? "now" : "no longer"} an administrator`,
    );
  },
});
