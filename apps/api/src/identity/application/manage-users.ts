import { Injectable } from "@nestjs/common";

import type { User } from "../domain/entities/user.js";
import { OwnAccountError, UserNotFoundError } from "../domain/errors.js";
import { UsersRepository } from "../domain/ports/users-repository.js";
import { SetPassword } from "./set-password.js";

/** What an administrator does with the accounts of the others. */
@Injectable()
export class ManageUsers {
  constructor(
    private readonly users: UsersRepository,
    private readonly setPassword: SetPassword,
  ) {}

  list(): User[] {
    return this.users.list();
  }

  async resetPassword(
    admin: User,
    userId: string,
    password: string,
  ): Promise<void> {
    const { username } = this.other(admin, userId);
    await this.setPassword.execute(username, password);
  }

  delete(admin: User, userId: string): void {
    this.users.delete(this.other(admin, userId).id);
  }

  private other(admin: User, userId: string): User {
    if (userId === admin.id) {
      throw new OwnAccountError();
    }
    const user = this.users.findById(userId);
    if (user === null) {
      throw new UserNotFoundError(userId);
    }
    return user;
  }
}
