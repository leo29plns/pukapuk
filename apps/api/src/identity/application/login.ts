import { SignInService } from "@nestjs/authentication";
import { Injectable } from "@nestjs/common";

import type { User } from "../domain/entities/user.js";
import { InvalidCredentialsError } from "../domain/errors.js";
import { SessionRepository } from "../domain/ports/session-repository.js";
import { VerifyCredentials } from "./verify-credentials.js";

/** Verifies credentials before creating an opaque session. */
@Injectable()
export class Login {
  constructor(
    private readonly verifyCredentials: VerifyCredentials,
    private readonly signInService: SignInService,
    private readonly sessions: SessionRepository,
  ) {}

  async execute(username: string, password: string): Promise<User> {
    const user = await this.verifyCredentials.execute(username, password);
    if (user === null) {
      throw new InvalidCredentialsError();
    }
    await this.sessions.deleteExpiredSessions(new Date());
    await this.signInService.signIn(user.id, { method: "password" });
    return user;
  }
}
