import { DomainError } from "../../kernel/domain-error.js";

export class AlbumNotFoundError extends DomainError {
  readonly kind = "not-found";

  constructor() {
    super("Album not found");
  }
}

export class MediaNotFoundError extends DomainError {
  readonly kind = "not-found";

  constructor() {
    super("Media not found");
  }
}

export class MediaNotReadyError extends DomainError {
  readonly kind = "conflict";

  constructor() {
    super("Media is not ready");
  }
}

export class InvalidCoverError extends DomainError {
  readonly kind = "invalid";

  constructor() {
    super("The cover must be a ready medium of this album");
  }
}

export class UnsupportedMediaError extends DomainError {
  readonly kind = "unsupported";

  constructor() {
    super("The file content is not a supported photo or video");
  }
}
