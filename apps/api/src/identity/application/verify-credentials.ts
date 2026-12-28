import { PasswordHasher } from "@nestjs/authentication";
import { Injectable } from "@nestjs/common";
import { loginInputSchema } from "@pukapuk/contract/identity";

import type { User } from "../domain/entities/user.js";
import { UsersRepository } from "../domain/ports/users-repository.js";

/** Verifies a password without starting a database transaction. */
@Injectable()
export class VerifyCredentials {
  constructor(
    private readonly users: UsersRepository,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async execute(username: string, password: string): Promise<User | null> {
    const input = loginInputSchema.parse({ username, password });
    const credentials = this.users.findCredentialsByUsername(input.username);
    const valid = await this.passwordHasher.verify(
      input.password,
      credentials?.passwordHash,
    );
    return valid && credentials !== null
      ? {
          id: credentials.id,
          username: credentials.username,
          createdAt: credentials.createdAt,
          isAdmin: credentials.isAdmin,
        }
      : null;
  }
}
