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
