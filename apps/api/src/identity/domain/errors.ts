import { DomainError } from "../../kernel/domain-error.js";

export class UsernameTakenError extends DomainError {
  readonly kind = "conflict";

  constructor(username: string) {
    super(`User ${username} already exists`);
  }
}

export class InvalidCredentialsError extends DomainError {
  readonly kind = "unauthenticated";

  constructor() {
    super("Invalid username or password");
  }
}

export class UserNotFoundError extends DomainError {
  readonly kind = "not-found";

  constructor(username: string) {
    super(`User ${username} does not exist`);
  }
}

/** Not "unauthenticated": the session is valid, and must stay open. */
export class WrongPasswordError extends DomainError {
  readonly kind = "forbidden";

  constructor() {
    super("The current password is wrong");
  }
}
