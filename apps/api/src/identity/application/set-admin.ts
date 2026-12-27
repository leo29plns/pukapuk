import { Injectable } from "@nestjs/common";

import { UserNotFoundError } from "../domain/errors.js";
import { UsersRepository } from "../domain/ports/users-repository.js";

/** Gives or takes back the right to manage the accounts. */
@Injectable()
export class SetAdmin {
  constructor(private readonly users: UsersRepository) {}

  execute(username: string, isAdmin: boolean): void {
    const user = this.users.findByUsername(username);
    if (user === null) {
      throw new UserNotFoundError(username);
    }
    this.users.setAdmin(user.id, isAdmin);
  }
}
