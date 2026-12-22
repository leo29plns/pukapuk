import { mkdirSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync, type StatementSync } from "node:sqlite";
import { fileURLToPath } from "node:url";

import type { OnModuleDestroy } from "@nestjs/common";

import type { DatabaseOptions } from "./database-options.js";

export class Database implements OnModuleDestroy {
  private readonly database: DatabaseSync;
  private open = true;

  constructor(options: DatabaseOptions) {
    if (options.filename !== ":memory:") {
      mkdirSync(dirname(options.filename), { recursive: true });
    }

    this.database = new DatabaseSync(options.filename);
    this.database.exec("PRAGMA foreign_keys = ON;");
    this.database.exec("PRAGMA journal_mode = WAL;");
    this.database.exec("PRAGMA busy_timeout = 5000;");
    this.migrate(
      options.migrationsDir ??
        fileURLToPath(new URL("./migrations", import.meta.url)),
    );
  }

  prepare(sql: string): StatementSync {
    return this.database.prepare(sql);
  }

  exec(sql: string): void {
    this.database.exec(sql);
  }

  close(): void {
    if (this.open) {
      this.database.close();
      this.open = false;
    }
  }

  onModuleDestroy(): void {
    this.close();
  }

  private migrate(migrationsDir: string): void {
    this.database.exec(
      "CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL);",
    );

    const files = readdirSync(migrationsDir)
      .filter((file) => file.endsWith(".sql"))
      .sort();
    const applied = this.database.prepare(
      "SELECT version FROM schema_migrations WHERE version = ?;",
    );
    const record = this.database.prepare(
      "INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?);",
    );

    for (const file of files) {
      const prefix = /^(\d+)-.+\.sql$/.exec(file)?.[1];
      if (prefix === undefined) {
        throw new Error(`Invalid migration filename: ${file}`);
      }

      const version = Number(prefix);
      if (applied.get(version) !== undefined) {
        continue;
      }

      this.database.exec("BEGIN IMMEDIATE;");
      try {
        this.database.exec(readFileSync(join(migrationsDir, file), "utf8"));
        record.run(version, new Date().toISOString());
        this.database.exec("COMMIT;");
      } catch (error) {
        this.database.exec("ROLLBACK;");
        throw error;
      }
    }
  }
}
