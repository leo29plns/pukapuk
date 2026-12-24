import { PasswordHasher } from "@nestjs/authentication";
import { Injectable } from "@nestjs/common";

import { UserNotFoundError } from "../domain/errors.js";
import { SessionRepository } from "../domain/ports/session-repository.js";
import { UsersRepository } from "../domain/ports/users-repository.js";

/** Replaces a password and signs the user out of every device. */
@Injectable()
export class SetPassword {
  constructor(
    private readonly users: UsersRepository,
    private readonly sessions: SessionRepository,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async execute(username: string, password: string): Promise<void> {
    const user = this.users.findByUsername(username);
    if (user === null) {
      throw new UserNotFoundError(username);
    }
    this.users.setPasswordHash(
      user.id,
      await this.passwordHasher.hash(password),
    );
    await this.sessions.deleteUserSessions(user.id);
  }
}
