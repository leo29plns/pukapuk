import { SignInService } from "@nestjs/authentication";
import { Injectable, UnauthorizedException } from "@nestjs/common";
import type { LoginInput } from "@pukapuk/shared";

import type { User } from "../domain/entities/user.js";
import { VerifyCredentials } from "./verify-credentials.js";

/** Verifies credentials before creating an opaque session. */
@Injectable()
export class Login {
  constructor(
    private readonly verifyCredentials: VerifyCredentials,
    private readonly signInService: SignInService,
  ) {}

  async execute(input: LoginInput): Promise<User> {
    const user = await this.verifyCredentials.execute(
      input.username,
      input.password,
    );
    if (user === null) {
      throw new UnauthorizedException("Invalid username or password");
    }
    await this.signInService.signIn(user.id, { method: "password" });
    return user;
  }
}
