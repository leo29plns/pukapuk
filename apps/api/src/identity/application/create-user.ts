import { PasswordHasher } from "@nestjs/authentication";
import { Injectable } from "@nestjs/common";
import { Transactional } from "@nestjs-cls/transactional";
import { loginInputSchema } from "@pukapuk/shared";

import type { User } from "../domain/entities/user.js";
import { UsersRepository } from "../domain/ports/users-repository.js";

/** Creates a user only after the asynchronous password hash is complete. */
@Injectable()
export class CreateUser {
  constructor(
    private readonly users: UsersRepository,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async execute(username: string, password: string): Promise<User> {
    const input = loginInputSchema.parse({ username, password });
    const passwordHash = await this.passwordHasher.hash(input.password);
    return this.commit(input.username, passwordHash);
  }

  @Transactional()
  commit(username: string, passwordHash: string): User {
    return this.users.create(username, passwordHash);
  }
}
