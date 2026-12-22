import { join } from "node:path";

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

  get databaseFilename(): string {
    return join(this.dataDir, "db", "gallery.sqlite");
  }

  get passwordLogN(): number {
    return this.nodeEnv === "test" ? 10 : 17;
  }
}
