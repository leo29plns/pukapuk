import type { Session } from "../entities/user.js";

/** Persistence port for opaque authentication sessions. */
export abstract class SessionRepository {
  abstract getSession(id: string): Promise<Session | undefined>;
  abstract createSession(record: Session): Promise<void>;
  abstract touchSession(id: string, lastActiveAt: Date): Promise<void>;
  abstract deleteSession(id: string): Promise<boolean>;
  abstract listUserSessions(userId: string): Promise<Session[]>;
  abstract deleteUserSessions(userId: string): Promise<void>;
  abstract deleteExpiredSessions(now: Date): Promise<void>;
}
