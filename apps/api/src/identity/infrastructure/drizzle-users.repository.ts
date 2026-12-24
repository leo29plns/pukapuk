import { randomUUID } from "node:crypto";

import { Injectable } from "@nestjs/common";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { users } from "../../database/schema/identity.js";
import { DatabaseTransactionHost } from "../../database/transaction-host.js";
import type { User, UserCredentials } from "../domain/entities/user.js";
import { UsersRepository } from "../domain/ports/users-repository.js";

const userRowSchema = z.object({
  id: z.uuid(),
  username: z.string(),
  passwordHash: z.string(),
  createdAt: z.iso.datetime({ offset: true }),
});

type UserRow = z.infer<typeof userRowSchema>;

const columns = {
  id: users.id,
  username: users.username,
  passwordHash: users.passwordHash,
  createdAt: users.createdAt,
};

const toUser = (row: UserRow): User => ({
  id: row.id,
  username: row.username,
  createdAt: row.createdAt,
});

@Injectable()
export class DrizzleUsersRepository extends UsersRepository {
  constructor(private readonly txHost: DatabaseTransactionHost) {
    super();
  }

  findById(id: string): User | null {
    const row = this.txHost.tx
      .select(columns)
      .from(users)
      .where(eq(users.id, id))
      .get();
    return row === undefined ? null : toUser(userRowSchema.parse(row));
  }

  findByUsername(username: string): User | null {
    const credentials = this.findCredentialsByUsername(username);
    return credentials === null ? null : toUser(credentials);
  }

  findCredentialsByUsername(username: string): UserCredentials | null {
    const row = this.txHost.tx
      .select(columns)
      .from(users)
      .where(eq(users.username, username))
      .get();
    if (row === undefined) {
      return null;
    }
    const parsed = userRowSchema.parse(row);
    return { ...toUser(parsed), passwordHash: parsed.passwordHash };
  }

  create(username: string, passwordHash: string): User {
    const user: User = {
      id: randomUUID(),
      username,
      createdAt: new Date().toISOString(),
    };
    this.txHost.tx
      .insert(users)
      .values({ ...user, passwordHash })
      .run();
    return user;
  }

  setPasswordHash(id: string, passwordHash: string): void {
    this.txHost.tx
      .update(users)
      .set({ passwordHash })
      .where(eq(users.id, id))
      .run();
  }
}
