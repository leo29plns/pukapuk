import {
  changePasswordInputSchema,
  PASSWORD_MIN_LENGTH,
  usernameSchema,
} from "@pukapuk/shared";

import { readPassword } from "../../cli/read-password.js";
import { runCommand } from "../../cli/run-command.js";
import { SetPassword } from "../application/set-password.js";

await runCommand(
  async () => {
    const username = usernameSchema.safeParse(process.argv[2]);
    if (!username.success) {
      throw new Error("Usage: user:password <username>");
    }
    const password = changePasswordInputSchema.shape.newPassword.safeParse(
      await readPassword(),
    );
    if (!password.success) {
      throw new Error(
        `The password must have ${PASSWORD_MIN_LENGTH} to 256 characters`,
      );
    }
    return { username: username.data, password: password.data };
  },
  async (app, { username, password }) => {
    await app.get(SetPassword).execute(username, password);
    return `Password of ${username} changed`;
  },
);
