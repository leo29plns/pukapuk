import { PasswordHasher } from "@nestjs/authentication";
import { Inject, Injectable } from "@nestjs/common";
import { loginInputSchema, type User } from "@pukapuk/shared";

import { USERS_REPOSITORY, type UsersRepository } from "./users-repository.js";

@Injectable()
export class UsersService {
  constructor(
    @Inject(USERS_REPOSITORY) private readonly users: UsersRepository,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async createUser(username: string, password: string): Promise<User> {
    const input = loginInputSchema.parse({ username, password });
    const passwordHash = await this.passwordHasher.hash(input.password);
    return this.users.create(input.username, passwordHash);
  }

  async verifyCredentials(
    username: string,
    password: string,
  ): Promise<User | null> {
    const input = loginInputSchema.parse({ username, password });
    const credentials = await this.users.findCredentialsByUsername(
      input.username,
    );
    const valid = await this.passwordHasher.verify(
      input.password,
      credentials?.passwordHash,
    );

    return valid && credentials !== null
      ? {
          id: credentials.id,
          username: credentials.username,
          createdAt: credentials.createdAt,
        }
      : null;
  }
}
