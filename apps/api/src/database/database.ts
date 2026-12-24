import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";

import { drizzle, type NodeSQLiteDatabase } from "drizzle-orm/node-sqlite";
import { migrate } from "drizzle-orm/node-sqlite/migrator";

import type { DatabaseOptions } from "./database-options.js";

export type Database = NodeSQLiteDatabase & { $client: DatabaseSync };

export function createDatabase(options: DatabaseOptions): Database {
  if (options.filename !== ":memory:") {
    mkdirSync(dirname(options.filename), { recursive: true });
  }

  const client = new DatabaseSync(options.filename);
  client.exec("PRAGMA journal_mode = WAL;");
  client.exec("PRAGMA busy_timeout = 5000;");
  const database = drizzle({ client });
  client.exec("PRAGMA foreign_keys = OFF;");
  try {
    migrate(database, {
      migrationsFolder:
        options.migrationsDir ??
        fileURLToPath(new URL("./migrations", import.meta.url)),
    });
    client.exec("PRAGMA foreign_keys = ON;");
  } catch (error) {
    client.close();
    throw error;
  }
  return database;
}
