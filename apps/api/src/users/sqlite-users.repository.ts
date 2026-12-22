import { randomUUID } from "node:crypto";

import { Injectable } from "@nestjs/common";
import type { User } from "@pukapuk/shared";
import { z } from "zod";

import { Database } from "../database/database.js";
import type { UserCredentials, UsersRepository } from "./users-repository.js";

const userRowSchema = z.object({
  id: z.uuid(),
  username: z.string(),
  passwordHash: z.string(),
  createdAt: z.iso.datetime({ offset: true }),
});

type UserRow = z.infer<typeof userRowSchema>;

const toUser = (row: UserRow): User => ({
  id: row.id,
  username: row.username,
  createdAt: row.createdAt,
});

@Injectable()
export class SqliteUsersRepository implements UsersRepository {
  constructor(private readonly database: Database) {}

  async findById(id: string): Promise<User | null> {
    const row = this.database
      .prepare(
        "SELECT id, username, password_hash AS passwordHash, created_at AS createdAt FROM users WHERE id = ?;",
      )
      .get(id);
    return row === undefined ? null : toUser(userRowSchema.parse(row));
  }

  async findByUsername(username: string): Promise<User | null> {
    const credentials = await this.findCredentialsByUsername(username);
    return credentials === null ? null : toUser(credentials);
  }

  async findCredentialsByUsername(
    username: string,
  ): Promise<UserCredentials | null> {
    const row = this.database
      .prepare(
        "SELECT id, username, password_hash AS passwordHash, created_at AS createdAt FROM users WHERE username = ?;",
      )
      .get(username);
    if (row === undefined) {
      return null;
    }

    const parsed = userRowSchema.parse(row);
    return { ...toUser(parsed), passwordHash: parsed.passwordHash };
  }

  async create(username: string, passwordHash: string): Promise<User> {
    const user: User = {
      id: randomUUID(),
      username,
      createdAt: new Date().toISOString(),
    };
    this.database
      .prepare(
        "INSERT INTO users (id, username, password_hash, created_at) VALUES (?, ?, ?, ?);",
      )
      .run(user.id, user.username, passwordHash, user.createdAt);
    return user;
  }
}
