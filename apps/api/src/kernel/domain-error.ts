/** Transport-neutral failure categories shared by every bounded context. */
export type DomainErrorKind =
  | "conflict"
  | "forbidden"
  | "invalid"
  | "not-found"
  | "unauthenticated"
  | "unsupported";

/** Base class of expected business failures; presentation decides how to expose them. */
export abstract class DomainError extends Error {
  abstract readonly kind: DomainErrorKind;
}
