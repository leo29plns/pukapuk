import { SignInService } from "@nestjs/authentication";
import { Injectable, UnauthorizedException } from "@nestjs/common";
import type { LoginInput, User } from "@pukapuk/shared";

import { UsersService } from "../users/users.service.js";

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly signInService: SignInService,
  ) {}

  async login(input: LoginInput): Promise<User> {
    const user = await this.users.verifyCredentials(
      input.username,
      input.password,
    );
    if (user === null) {
      throw new UnauthorizedException("Invalid username or password");
    }

    await this.signInService.signIn(user.id, { method: "password" });
    return user;
  }

  async logout(): Promise<void> {
    await this.signInService.signOut();
  }
}
