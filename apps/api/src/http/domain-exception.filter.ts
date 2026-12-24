import {
  type ArgumentsHost,
  BadRequestException,
  Catch,
  ConflictException,
  ForbiddenException,
  type HttpException,
  NotFoundException,
  UnauthorizedException,
  UnsupportedMediaTypeException,
} from "@nestjs/common";
import { BaseExceptionFilter } from "@nestjs/core";

import { DomainError, type DomainErrorKind } from "../kernel/domain-error.js";

const httpExceptions: Record<
  DomainErrorKind,
  new (
    message: string,
  ) => HttpException
> = {
  conflict: ConflictException,
  forbidden: ForbiddenException,
  invalid: BadRequestException,
  "not-found": NotFoundException,
  unauthenticated: UnauthorizedException,
  unsupported: UnsupportedMediaTypeException,
};

/** Single place where domain failures become HTTP responses. */
@Catch(DomainError)
export class DomainExceptionFilter extends BaseExceptionFilter<DomainError> {
  override catch(error: DomainError, host: ArgumentsHost): void {
    super.catch(
      new httpExceptions[error.kind](error.message) as unknown as DomainError,
      host,
    );
  }
}
