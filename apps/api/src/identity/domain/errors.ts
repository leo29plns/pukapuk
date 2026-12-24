import { DomainError } from "../../kernel/domain-error.js";

export class InvalidCredentialsError extends DomainError {
  readonly kind = "unauthenticated";

  constructor() {
    super("Invalid username or password");
  }
}
