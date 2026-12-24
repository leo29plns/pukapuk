import {
  AuthenticationStorage,
  type SessionStore,
} from "@nestjs/authentication";
import { Injectable } from "@nestjs/common";
import { and, eq, lt } from "drizzle-orm";
import { z } from "zod";
import { sessions } from "../../database/schema/identity.js";
import { DatabaseTransactionHost } from "../../database/transaction-host.js";
import type { Session } from "../domain/entities/user.js";
import { SessionRepository } from "../domain/ports/session-repository.js";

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

const columns = {
  id: sessions.id,
  userId: sessions.userId,
  createdAt: sessions.createdAt,
  expiresAt: sessions.expiresAt,
  lastActiveAt: sessions.lastActiveAt,
  mfa: sessions.mfa,
  metadata: sessions.metadata,
};

const toSession = (row: SessionRow): Session => ({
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
export class DrizzleSessionStore
  extends SessionRepository
  implements SessionStore
{
  constructor(
    private readonly txHost: DatabaseTransactionHost,
    storage: AuthenticationStorage,
  ) {
    super();
    storage.registerSource({ sessions: this });
  }

  getSession(id: string): Promise<Session | undefined> {
    return this.resolve(() => {
      const row = this.txHost.tx
        .select(columns)
        .from(sessions)
        .where(eq(sessions.id, id))
        .get();
      return row === undefined
        ? undefined
        : toSession(sessionRowSchema.parse(row));
    });
  }

  createSession(record: Session): Promise<void> {
    return this.resolve(() => {
      this.txHost.tx
        .insert(sessions)
        .values({
          id: record.id,
          userId: record.userId,
          createdAt: record.createdAt.toISOString(),
          expiresAt: record.expiresAt.toISOString(),
          lastActiveAt: record.lastActiveAt.toISOString(),
          mfa: record.mfa ?? null,
          metadata:
            record.metadata === undefined
              ? null
              : JSON.stringify(record.metadata),
        })
        .run();
    });
  }

  touchSession(id: string, lastActiveAt: Date): Promise<void> {
    return this.resolve(() => {
      const timestamp = lastActiveAt.toISOString();
      this.txHost.tx
        .update(sessions)
        .set({ lastActiveAt: timestamp })
        .where(and(eq(sessions.id, id), lt(sessions.lastActiveAt, timestamp)))
        .run();
    });
  }

  deleteSession(id: string): Promise<boolean> {
    return this.resolve(() => {
      const result = this.txHost.tx
        .delete(sessions)
        .where(eq(sessions.id, id))
        .run();
      return Number(result.changes) > 0;
    });
  }

  listUserSessions(userId: string): Promise<Session[]> {
    return this.resolve(() =>
      this.txHost.tx
        .select(columns)
        .from(sessions)
        .where(eq(sessions.userId, userId))
        .all()
        .map((row) => toSession(sessionRowSchema.parse(row))),
    );
  }

  deleteUserSessions(userId: string): Promise<void> {
    return this.resolve(() => {
      this.txHost.tx.delete(sessions).where(eq(sessions.userId, userId)).run();
    });
  }

  deleteExpiredSessions(now: Date): Promise<void> {
    return this.resolve(() => {
      this.txHost.tx
        .delete(sessions)
        .where(lt(sessions.expiresAt, now.toISOString()))
        .run();
    });
  }

  private resolve<T>(operation: () => T): Promise<T> {
    try {
      return Promise.resolve(operation());
    } catch (error) {
      return Promise.reject(error);
    }
  }
}
