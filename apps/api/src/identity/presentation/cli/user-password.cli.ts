import {
  changePasswordInputSchema,
  PASSWORD_MIN_LENGTH,
  usernameSchema,
} from "@pukapuk/contract/identity";

import { defineCommand } from "../../../cli/command.js";
import { readPassword } from "../../../cli/read-password.js";
import { SetPassword } from "../../application/set-password.js";

export const userPassword = defineCommand({
  usage: "<username>",
  description: "Replace a forgotten password",
  async prepare([name, ...others]) {
    const username = usernameSchema.safeParse(name);
    if (!username.success || others.length > 0) {
      return undefined;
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
  async execute(app, { username, password }) {
    await app.get(SetPassword).execute(username, password);
    return `Password of ${username} changed`;
  },
});
