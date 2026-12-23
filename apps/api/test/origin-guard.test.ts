import type { ExecutionContext } from "@nestjs/common";
import { ForbiddenException } from "@nestjs/common";
import type { ConfigType } from "@nestjs/config";
import { describe, expect, it } from "vitest";

import { webConfig } from "../src/config/web.config.js";
import { OriginGuard } from "../src/identity/presentation/origin.guard.js";

function config(trustProxy: boolean): ConfigType<typeof webConfig> {
  return {
    distDir: "/tmp/web-dist",
    allowedHosts: ["gallery.test"],
    trustProxy,
  };
}

function context(
  headers: Record<string, string>,
  method = "POST",
): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => ({ headers, method }),
    }),
  } as unknown as ExecutionContext;
}

describe("OriginGuard", () => {
  it("ignores forwarded proto when the proxy is not trusted", () => {
    const guard = new OriginGuard(config(false));
    expect(() =>
      guard.canActivate(
        context({
          host: "gallery.test",
          origin: "https://gallery.test",
          "x-forwarded-proto": "https",
        }),
      ),
    ).toThrow(ForbiddenException);
    expect(
      guard.canActivate(
        context({
          host: "gallery.test",
          origin: "http://gallery.test",
          "x-forwarded-proto": "https",
        }),
      ),
    ).toBe(true);
  });

  it("uses forwarded proto when the proxy is trusted", () => {
    const guard = new OriginGuard(config(true));
    expect(
      guard.canActivate(
        context({
          host: "gallery.test",
          origin: "https://gallery.test",
          "x-forwarded-proto": "https",
        }),
      ),
    ).toBe(true);
    expect(() =>
      guard.canActivate(
        context({
          host: "gallery.test",
          origin: "http://gallery.test",
          "x-forwarded-proto": "https",
        }),
      ),
    ).toThrow(ForbiddenException);
  });

  it("allows reads and requests without an origin", () => {
    const guard = new OriginGuard(config(false));
    expect(guard.canActivate(context({ host: "gallery.test" }, "GET"))).toBe(
      true,
    );
    expect(guard.canActivate(context({ host: "gallery.test" }))).toBe(true);
  });

  it("rejects a cross-origin state change", () => {
    const guard = new OriginGuard(config(false));
    expect(() =>
      guard.canActivate(
        context({ host: "gallery.test", origin: "https://attacker.example" }),
      ),
    ).toThrow(ForbiddenException);
  });
});
