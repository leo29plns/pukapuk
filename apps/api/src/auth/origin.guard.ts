import type { IncomingHttpHeaders } from "node:http";

import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
} from "@nestjs/common";

const firstHeader = (
  value: string | string[] | undefined,
): string | undefined => (Array.isArray(value) ? value[0] : value);

@Injectable()
export class OriginGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context
      .switchToHttp()
      .getRequest<{ headers: IncomingHttpHeaders; method?: string }>();
    if (
      request.method === undefined ||
      !["POST", "PUT", "PATCH", "DELETE"].includes(request.method)
    ) {
      return true;
    }

    const origin = request.headers.origin;
    if (origin === undefined) {
      return true;
    }

    const host =
      firstHeader(request.headers["x-forwarded-host"]) ?? request.headers.host;
    const protocol =
      firstHeader(request.headers["x-forwarded-proto"]) ?? "http";
    if (host === undefined || origin !== `${protocol}://${host}`) {
      throw new ForbiddenException("Cross-origin state changes are forbidden");
    }

    return true;
  }
}
