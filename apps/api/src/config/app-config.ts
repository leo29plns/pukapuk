import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

import type { Environment } from "./env.schema.js";

@Injectable()
export class AppConfig {
  constructor(private readonly config: ConfigService) {}

  get port(): number {
    return this.config.getOrThrow<number>("PORT");
  }

  get host(): string {
    return this.config.getOrThrow<string>("HOST");
  }

  get dataDir(): string {
    return this.config.getOrThrow<string>("DATA_DIR");
  }

  get nodeEnv(): Environment["NODE_ENV"] {
    return this.config.getOrThrow<Environment["NODE_ENV"]>("NODE_ENV");
  }

  get isProduction(): boolean {
    return this.nodeEnv === "production";
  }

  get webDistDir(): string {
    return (
      this.config.get<string>("WEB_DIST_DIR") ??
      resolve(dirname(fileURLToPath(import.meta.url)), "../../../web/dist")
    );
  }

  get webAllowedHosts(): string[] {
    return this.config
      .getOrThrow<string>("WEB_ALLOWED_HOSTS")
      .split(",")
      .map((host) => host.trim())
      .filter((host) => host.length > 0);
  }

  get trustProxy(): boolean {
    return this.config.getOrThrow<boolean>("TRUST_PROXY");
  }

  get databaseFilename(): string {
    return join(this.dataDir, "db", "gallery.sqlite");
  }

  get passwordLogN(): number {
    return this.nodeEnv === "test" ? 10 : 17;
  }
}
