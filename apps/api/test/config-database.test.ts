import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

import { describe, expect, it } from "vitest";

import { envSchema } from "../src/config/env.schema.js";
import { createDatabase, type Database } from "../src/database/database.js";

const userId = "00000000-0000-4000-8000-000000000001";
const albumId = "00000000-0000-4000-8000-000000000010";
const mediaId = "00000000-0000-4000-8000-000000000011";

describe("configuration and database", () => {
  it("validates defaults and invalid environment values", () => {
    expect(envSchema.parse({})).toMatchObject({
      PORT: 3000,
      HOST: "127.0.0.1",
      DATA_DIR: "/data",
      WEB_ALLOWED_HOSTS: "127.0.0.1,localhost",
      TRUST_PROXY: false,
      NODE_ENV: "development",
    });
    expect(envSchema.safeParse({ PORT: "invalid" }).success).toBe(false);
    expect(envSchema.safeParse({ SESSION_SECRET: "short" }).success).toBe(
      false,
    );
  });

  it("runs Drizzle migrations once and enforces constraints", async () => {
    const directory = await mkdtemp(join(tmpdir(), "pukapuk-database-"));
    const filename = join(directory, "gallery.sqlite");
    let database: Database | undefined;

    try {
      const db = createDatabase({ filename });
      database = db;
      expect(
        db.$client
          .prepare("SELECT COUNT(*) AS count FROM __drizzle_migrations;")
          .get(),
      ).toMatchObject({ count: 3 });
      expect(db.$client.prepare("PRAGMA foreign_keys;").get()).toMatchObject({
        foreign_keys: 1,
      });
      expect(db.$client.prepare("PRAGMA journal_mode;").get()).toMatchObject({
        journal_mode: "wal",
      });

      const now = new Date().toISOString();
      const insertUser = db.$client.prepare(
        "INSERT INTO users (id, username, password_hash, created_at) VALUES (?, ?, ?, ?);",
      );
      insertUser.run(userId, "alice", "hash", now);
      expect(() =>
        insertUser.run(
          "00000000-0000-4000-8000-000000000002",
          "alice",
          "hash",
          now,
        ),
      ).toThrow(/UNIQUE/);
      expect(() =>
        db.$client
          .prepare(
            "INSERT INTO sessions (id, user_id, created_at, expires_at, last_active_at) VALUES (?, ?, ?, ?, ?);",
          )
          .run(
            "session-1",
            "00000000-0000-4000-8000-000000000099",
            now,
            now,
            now,
          ),
      ).toThrow(/FOREIGN KEY/);

      db.$client
        .prepare(
          "INSERT INTO albums (id, title, source_dir, created_at) VALUES (?, ?, ?, ?);",
        )
        .run(albumId, "Album", "album", now);
      const insertMedia = db.$client.prepare(
        "INSERT INTO media (id, album_id, kind, content_hash, source_path, width, height, duration_ms, position, created_at) VALUES (?, ?, 'photo', ?, ?, 10, 10, NULL, 0, ?);",
      );
      insertMedia.run(mediaId, albumId, "a".repeat(64), "album/photo.png", now);
      expect(() =>
        insertMedia.run(
          "00000000-0000-4000-8000-000000000012",
          albumId,
          "a".repeat(64),
          "album/copy.png",
          now,
        ),
      ).toThrow(/UNIQUE/);
      const insertFavorite = db.$client.prepare(
        "INSERT INTO favorites (user_id, media_id, created_at) VALUES (?, ?, ?);",
      );
      insertFavorite.run(userId, mediaId, now);
      expect(() => insertFavorite.run(userId, mediaId, now)).toThrow(/UNIQUE/);
      expect(() =>
        insertFavorite.run(userId, "00000000-0000-4000-8000-000000000099", now),
      ).toThrow(/FOREIGN KEY/);
      db.$client.close();
      database = undefined;

      const reopened = createDatabase({ filename });
      database = reopened;
      expect(
        reopened.$client
          .prepare("SELECT COUNT(*) AS count FROM __drizzle_migrations;")
          .get(),
      ).toMatchObject({ count: 3 });
    } finally {
      database?.$client.close();
      await rm(directory, { recursive: true, force: true });
    }
  });

  it("preserves legacy identifiers, favorites and migration history", async () => {
    const directory = await mkdtemp(join(tmpdir(), "pukapuk-legacy-"));
    const filename = join(directory, "gallery.sqlite");
    let database: Database | undefined;

    try {
      const legacy = new DatabaseSync(filename);
      legacy.exec(`
        CREATE TABLE schema_migrations (version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL);
        CREATE TABLE users (
          id TEXT PRIMARY KEY,
          username TEXT NOT NULL UNIQUE,
          password_hash TEXT NOT NULL,
          created_at TEXT NOT NULL
        );
        CREATE TABLE sessions (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          created_at TEXT NOT NULL,
          expires_at TEXT NOT NULL,
          last_active_at TEXT NOT NULL,
          mfa TEXT,
          metadata TEXT
        );
        CREATE TABLE albums (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          slug TEXT NOT NULL UNIQUE,
          source_dir TEXT NOT NULL UNIQUE,
          created_at TEXT NOT NULL,
          cover_media_id TEXT REFERENCES media(id) ON DELETE SET NULL
        );
        CREATE TABLE media (
          id TEXT PRIMARY KEY,
          album_id TEXT NOT NULL REFERENCES albums(id) ON DELETE CASCADE,
          kind TEXT NOT NULL CHECK (kind IN ('photo', 'video')),
          content_hash TEXT NOT NULL,
          source_path TEXT NOT NULL,
          width INTEGER NOT NULL CHECK (width > 0),
          height INTEGER NOT NULL CHECK (height > 0),
          duration_ms INTEGER CHECK (duration_ms IS NULL OR duration_ms >= 0),
          taken_at TEXT,
          position INTEGER NOT NULL CHECK (position >= 0),
          created_at TEXT NOT NULL,
          UNIQUE (album_id, content_hash)
        );
        CREATE TABLE favorites (
          user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          media_id TEXT NOT NULL REFERENCES media(id) ON DELETE CASCADE,
          created_at TEXT NOT NULL,
          PRIMARY KEY (user_id, media_id)
        );
      `);
      const now = new Date().toISOString();
      for (const version of [1, 2, 3]) {
        legacy
          .prepare(
            "INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?);",
          )
          .run(version, now);
      }
      legacy
        .prepare(
          "INSERT INTO users (id, username, password_hash, created_at) VALUES (?, ?, ?, ?);",
        )
        .run(userId, "alice", "hash", now);
      legacy
        .prepare(
          "INSERT INTO albums (id, title, slug, source_dir, cover_media_id, created_at) VALUES (?, ?, ?, ?, NULL, ?);",
        )
        .run(albumId, "Été", "ete", "Été", now);
      legacy
        .prepare(
          "INSERT INTO media (id, album_id, kind, content_hash, source_path, width, height, duration_ms, taken_at, position, created_at) VALUES (?, ?, 'photo', ?, ?, 10, 10, NULL, ?, 0, ?);",
        )
        .run(mediaId, albumId, "a".repeat(64), "Été/photo.png", now, now);
      legacy
        .prepare("UPDATE albums SET cover_media_id = ? WHERE id = ?;")
        .run(mediaId, albumId);
      legacy
        .prepare(
          "INSERT INTO favorites (user_id, media_id, created_at) VALUES (?, ?, ?);",
        )
        .run(userId, mediaId, now);
      legacy.close();

      const db = createDatabase({ filename });
      database = db;
      expect(
        db.$client.prepare("SELECT id, title FROM albums;").get(),
      ).toMatchObject({ id: albumId, title: "Été" });
      expect(
        db.$client
          .prepare("PRAGMA table_info(albums);")
          .all()
          .some((column) => column.name === "sl" + "ug"),
      ).toBe(false);
      expect(
        db.$client.prepare("SELECT id, album_id FROM media;").get(),
      ).toMatchObject({ id: mediaId, album_id: albumId });
      expect(
        db.$client.prepare("SELECT user_id, media_id FROM favorites;").get(),
      ).toMatchObject({ user_id: userId, media_id: mediaId });
      expect(
        db.$client
          .prepare("SELECT COUNT(*) AS count FROM schema_migrations;")
          .get(),
      ).toMatchObject({ count: 3 });
      expect(
        db.$client
          .prepare("SELECT COUNT(*) AS count FROM __drizzle_migrations;")
          .get(),
      ).toMatchObject({ count: 3 });
    } finally {
      database?.$client.close();
      await rm(directory, { recursive: true, force: true });
    }
  });
});
