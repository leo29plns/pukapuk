import type { IncomingHttpHeaders } from "node:http";

import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
} from "@nestjs/common";
import type { ConfigType } from "@nestjs/config";

import { webConfig } from "../config/web.config.js";

const firstHeader = (
  value: string | string[] | undefined,
): string | undefined => (Array.isArray(value) ? value[0] : value);

/** Rejects state changes that a browser sends from another site. */
@Injectable()
export class OriginGuard implements CanActivate {
  constructor(
    @Inject(webConfig.KEY)
    private readonly config: ConfigType<typeof webConfig>,
  ) {}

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

    const host = request.headers.host;
    const protocol = this.config.trustProxy
      ? (firstHeader(request.headers["x-forwarded-proto"]) ?? "http")
      : "http";
    if (host === undefined || origin !== `${protocol}://${host}`) {
      throw new ForbiddenException("Cross-origin state changes are forbidden");
    }

    return true;
  }
}
