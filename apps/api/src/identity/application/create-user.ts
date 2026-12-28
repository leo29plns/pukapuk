import { PasswordHasher } from "@nestjs/authentication";
import { Injectable } from "@nestjs/common";
import { loginInputSchema } from "@pukapuk/contract/identity";

import type { User } from "../domain/entities/user.js";
import { UsernameTakenError } from "../domain/errors.js";
import { UsersRepository } from "../domain/ports/users-repository.js";

/** Creates a user only after the asynchronous password hash is complete. */
@Injectable()
export class CreateUser {
  constructor(
    private readonly users: UsersRepository,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async execute(
    username: string,
    password: string,
    isAdmin = false,
  ): Promise<User> {
    const input = loginInputSchema.parse({ username, password });
    if (this.users.findByUsername(input.username) !== null) {
      throw new UsernameTakenError(input.username);
    }
    const passwordHash = await this.passwordHasher.hash(input.password);
    return this.users.create(input.username, passwordHash, isAdmin);
  }
}
