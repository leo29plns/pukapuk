import {
  AuthenticationRegistry,
  SessionCookieProvider,
  type SessionRecord,
} from "@nestjs/authentication";
import { Inject, Injectable } from "@nestjs/common";
import type { User } from "@pukapuk/shared";

import {
  USERS_REPOSITORY,
  type UsersRepository,
} from "../users/users-repository.js";

@Injectable()
export class SessionAuthProvider extends SessionCookieProvider<User> {
  constructor(
    @Inject(USERS_REPOSITORY) private readonly users: UsersRepository,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this);
  }

  protected async validate(session: SessionRecord): Promise<User | null> {
    return this.users.findById(session.userId);
  }
}
