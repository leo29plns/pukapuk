import {
  AuthenticationStorage,
  type SessionRecord,
  type SessionStore,
} from "@nestjs/authentication";
import { Injectable } from "@nestjs/common";
import { z } from "zod";

import { Database } from "../database/database.js";

const sessionRowSchema = z.object({
  id: z.string(),
  userId: z.uuid(),
  createdAt: z.iso.datetime({ offset: true }),
  expiresAt: z.iso.datetime({ offset: true }),
  lastActiveAt: z.iso.datetime({ offset: true }),
  mfa: z.enum(["pending", "verified"]).nullable(),
  metadata: z.string().nullable(),
});

const metadataSchema = z.record(z.string(), z.unknown());
type SessionRow = z.infer<typeof sessionRowSchema>;

const toSessionRecord = (row: SessionRow): SessionRecord => ({
  id: row.id,
  userId: row.userId,
  createdAt: new Date(row.createdAt),
  expiresAt: new Date(row.expiresAt),
  lastActiveAt: new Date(row.lastActiveAt),
  ...(row.mfa === null ? {} : { mfa: row.mfa }),
  ...(row.metadata === null
    ? {}
    : { metadata: metadataSchema.parse(JSON.parse(row.metadata)) }),
});

@Injectable()
export class SqliteSessionStore implements SessionStore {
  constructor(
    private readonly database: Database,
    storage: AuthenticationStorage,
  ) {
    storage.registerSource({ sessions: this });
  }

  async getSession(id: string): Promise<SessionRecord | undefined> {
    const row = this.database
      .prepare(
        "SELECT id, user_id AS userId, created_at AS createdAt, expires_at AS expiresAt, last_active_at AS lastActiveAt, mfa, metadata FROM sessions WHERE id = ?;",
      )
      .get(id);
    return row === undefined
      ? undefined
      : toSessionRecord(sessionRowSchema.parse(row));
  }

  async createSession(record: SessionRecord): Promise<void> {
    this.database
      .prepare(
        "INSERT INTO sessions (id, user_id, created_at, expires_at, last_active_at, mfa, metadata) VALUES (?, ?, ?, ?, ?, ?, ?);",
      )
      .run(
        record.id,
        record.userId,
        record.createdAt.toISOString(),
        record.expiresAt.toISOString(),
        record.lastActiveAt.toISOString(),
        record.mfa ?? null,
        record.metadata === undefined ? null : JSON.stringify(record.metadata),
      );
  }

  async touchSession(id: string, lastActiveAt: Date): Promise<void> {
    this.database
      .prepare(
        "UPDATE sessions SET last_active_at = ? WHERE id = ? AND last_active_at < ?;",
      )
      .run(lastActiveAt.toISOString(), id, lastActiveAt.toISOString());
  }

  async deleteSession(id: string): Promise<boolean> {
    const result = this.database
      .prepare("DELETE FROM sessions WHERE id = ?;")
      .run(id);
    return Number(result.changes) > 0;
  }

  async listUserSessions(userId: string): Promise<SessionRecord[]> {
    return this.database
      .prepare(
        "SELECT id, user_id AS userId, created_at AS createdAt, expires_at AS expiresAt, last_active_at AS lastActiveAt, mfa, metadata FROM sessions WHERE user_id = ?;",
      )
      .all(userId)
      .map((row) => toSessionRecord(sessionRowSchema.parse(row)));
  }

  async deleteUserSessions(userId: string): Promise<void> {
    this.database
      .prepare("DELETE FROM sessions WHERE user_id = ?;")
      .run(userId);
  }
}
