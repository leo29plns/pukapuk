import { SignInService } from "@nestjs/authentication";
import { Injectable } from "@nestjs/common";
import type { ChangePasswordInput } from "@pukapuk/contract/identity";

import type { User } from "../domain/entities/user.js";
import { WrongPasswordError } from "../domain/errors.js";
import { SetPassword } from "./set-password.js";
import { VerifyCredentials } from "./verify-credentials.js";

/** Lets a user choose a new password; only this browser stays signed in. */
@Injectable()
export class ChangePassword {
  constructor(
    private readonly verifyCredentials: VerifyCredentials,
    private readonly setPassword: SetPassword,
    private readonly signInService: SignInService,
  ) {}

  async execute(
    { id, username }: User,
    { currentPassword, newPassword }: ChangePasswordInput,
  ): Promise<void> {
    const verified = await this.verifyCredentials.execute(
      username,
      currentPassword,
    );
    if (verified === null) {
      throw new WrongPasswordError();
    }
    await this.setPassword.execute(username, newPassword);
    await this.signInService.signIn(id, { method: "password" });
  }
}
