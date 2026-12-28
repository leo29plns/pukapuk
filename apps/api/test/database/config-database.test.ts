import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

import { describe, expect, it, vi } from "vitest";

import { envSchema } from "../../src/config/env.schema.js";
import { storageConfig } from "../../src/config/storage.config.js";
import { webConfig } from "../../src/config/web.config.js";
import { createDatabase, type Database } from "../../src/database/database.js";

const userId = "00000000-0000-4000-8000-000000000001";
const albumId = "00000000-0000-4000-8000-000000000010";
const mediaId = "00000000-0000-4000-8000-000000000011";

describe("configuration and database", () => {
  it("validates defaults and invalid environment values", () => {
    expect(envSchema.parse({})).toMatchObject({
      PORT: 3000,
      HOST: "127.0.0.1",
      DATA_DIR: "/data",
      WEB_ALLOWED_HOSTS: "",
      TRUST_PROXY: false,
      NODE_ENV: "development",
    });
    expect(envSchema.safeParse({ PORT: "invalid" }).success).toBe(false);
  });

  it("keeps the library in a bucket only when one is given", () => {
    vi.stubEnv("S3_ENDPOINT", "https://s3.example.com");
    try {
      expect(storageConfig().s3).toBeNull();
      vi.stubEnv("S3_BUCKET", "gallery");
      expect(() => storageConfig()).toThrow("needs S3_ACCESS_KEY_ID");
      vi.stubEnv("S3_ACCESS_KEY_ID", "id");
      vi.stubEnv("S3_SECRET_ACCESS_KEY", "secret");
      expect(storageConfig().s3).toEqual({
        bucket: "gallery",
        credentials: { accessKeyId: "id", secretAccessKey: "secret" },
        endpoint: "https://s3.example.com",
        forcePathStyle: true,
      });
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("keeps the local addresses when a public host is allowed", () => {
    vi.stubEnv("WEB_ALLOWED_HOSTS", "gallery.example.com, ");
    try {
      expect(webConfig().allowedHosts).toEqual([
        "127.0.0.1",
        "localhost",
        "gallery.example.com",
      ]);
    } finally {
      vi.unstubAllEnvs();
    }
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
      ).toMatchObject({ count: 6 });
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
      ).toMatchObject({ count: 6 });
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
      const legacyMigration = await readFile(
        new URL(
          "../../src/database/migrations/20261223100846_special_green_goblin/migration.sql",
          import.meta.url,
        ),
        "utf8",
      );
      legacy.exec(legacyMigration.replaceAll("--> statement-breakpoint", ""));
      legacy.exec(
        "CREATE TABLE schema_migrations (version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL);",
      );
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
        .prepare("INSERT INTO albums VALUES (?, ?, ?, ?, NULL, ?);")
        .run(albumId, "Été", "été", "Été", now);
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
        db.$client.prepare("SELECT cover_media_id FROM albums;").get(),
      ).toMatchObject({ cover_media_id: mediaId });
      expect(
        db.$client.prepare("PRAGMA table_info(albums);").all(),
      ).toMatchObject([
        { name: "id" },
        { name: "title" },
        { name: "source_dir" },
        { name: "cover_media_id" },
        { name: "created_at" },
        { name: "sort_order" },
        { name: "note" },
      ]);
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
      ).toMatchObject({ count: 6 });
    } finally {
      database?.$client.close();
      await rm(directory, { recursive: true, force: true });
    }
  });
});
