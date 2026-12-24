import type { IncomingMessage, ServerResponse } from "node:http";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

import { Inject, Injectable } from "@nestjs/common";
import type { ConfigType } from "@nestjs/config";
import type {
  NestNodeApplication,
  NodeRequest,
  NodeResponse,
} from "@nestjs/platform-node";

import { webConfig } from "../config/web.config.js";

type Next = (error?: unknown) => void;
type AstroHandler = (
  request: IncomingMessage,
  response: ServerResponse,
  next: Next,
) => Promise<void> | void;

interface AstroEntry {
  handler: AstroHandler;
}

const firstHeader = (
  value: string | string[] | undefined,
): string | undefined => (Array.isArray(value) ? value[0] : value);

@Injectable()
export class WebRuntime {
  constructor(
    @Inject(webConfig.KEY)
    private readonly config: ConfigType<typeof webConfig>,
  ) {}

  async mount(app: NestNodeApplication): Promise<void> {
    const distDir = this.config.distDir;
    const entryUrl = pathToFileURL(join(distDir, "server", "entry.mjs")).href;
    const entry = (await import(entryUrl)) as AstroEntry;
    if (typeof entry.handler !== "function") {
      throw new Error("The Astro middleware entry has no handler export");
    }

    // These names carry a content hash, so a file never changes.
    app.useStaticAssets(join(distDir, "client", "_astro"), {
      prefix: "/_astro/",
      immutable: true,
      maxAge: "1y",
    });
    app.useStaticAssets(join(distDir, "client"), {
      fallthrough: true,
      index: false,
    });
    app.use((request: NodeRequest, response: NodeResponse, next: Next) => {
      const forwardedHost = firstHeader(request.headers["x-forwarded-host"]);
      const host = this.config.trustProxy
        ? (forwardedHost ?? request.headers.host)
        : request.headers.host;
      if (!this.isAllowedHost(host)) {
        response.statusCode = 403;
        response.end("Forbidden");
        return;
      }
      if (!this.config.trustProxy) {
        for (const header of [
          "x-forwarded-host",
          "x-forwarded-port",
          "x-forwarded-proto",
          "x-forwarded-for",
        ]) {
          delete request.headers[header];
        }
      }

      const pathname = (request.url ?? "/").split("?", 1)[0];
      if (pathname === "/api" || pathname?.startsWith("/api/")) {
        next();
        return;
      }
      return entry.handler(request, response, next);
    });
  }

  private isAllowedHost(host: string | undefined): boolean {
    if (host === undefined) {
      return false;
    }
    try {
      const hostname = new URL(`http://${host}`).hostname;
      return this.config.allowedHosts.includes(hostname);
    } catch {
      return false;
    }
  }
}
