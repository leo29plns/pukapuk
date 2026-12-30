import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";

import { drizzle, type NodeSQLiteDatabase } from "drizzle-orm/node-sqlite";
import { migrate } from "drizzle-orm/node-sqlite/migrator";

export type Database = NodeSQLiteDatabase & { $client: DatabaseSync };

export function createDatabase(filename: string): Database {
  if (filename !== ":memory:") {
    mkdirSync(dirname(filename), { recursive: true });
  }

  const client = new DatabaseSync(filename);
  client.exec("PRAGMA journal_mode = WAL;");
  client.exec("PRAGMA busy_timeout = 5000;");
  const database = drizzle({ client });
  client.exec("PRAGMA foreign_keys = OFF;");
  try {
    migrate(database, {
      migrationsFolder: fileURLToPath(new URL("./migrations", import.meta.url)),
    });
    client.exec("PRAGMA foreign_keys = ON;");
  } catch (error) {
    client.close();
    throw error;
  }
  return database;
}
