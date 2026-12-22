import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { envSchema } from "../src/config/env.schema.js";
import { Database } from "../src/database/database.js";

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

  it("runs numbered migrations once and enforces constraints", async () => {
    const directory = await mkdtemp(join(tmpdir(), "pukapuk-database-"));
    const filename = join(directory, "gallery.sqlite");
    let database: Database | undefined;

    try {
      database = new Database({ filename });
      expect(
        database
          .prepare("SELECT COUNT(*) AS count FROM schema_migrations;")
          .get(),
      ).toMatchObject({ count: 3 });
      expect(database.prepare("PRAGMA foreign_keys;").get()).toMatchObject({
        foreign_keys: 1,
      });
      expect(database.prepare("PRAGMA journal_mode;").get()).toMatchObject({
        journal_mode: "wal",
      });

      const insertUser = database.prepare(
        "INSERT INTO users (id, username, password_hash, created_at) VALUES (?, ?, ?, ?);",
      );
      insertUser.run("user-1", "alice", "hash", new Date().toISOString());
      expect(() =>
        insertUser.run("user-2", "alice", "hash", new Date().toISOString()),
      ).toThrow(/UNIQUE/);
      expect(() =>
        database
          ?.prepare(
            "INSERT INTO sessions (id, user_id, created_at, expires_at, last_active_at) VALUES (?, ?, ?, ?, ?);",
          )
          .run(
            "session-1",
            "missing-user",
            new Date().toISOString(),
            new Date().toISOString(),
            new Date().toISOString(),
          ),
      ).toThrow(/FOREIGN KEY/);

      const now = new Date().toISOString();
      const albumId = "00000000-0000-4000-8000-000000000010";
      const mediaId = "00000000-0000-4000-8000-000000000011";
      database
        .prepare(
          "INSERT INTO albums (id, title, slug, source_dir, created_at) VALUES (?, ?, ?, ?, ?);",
        )
        .run(albumId, "Album", "album", "album", now);
      const insertMedia = database.prepare(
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
      const insertFavorite = database.prepare(
        "INSERT INTO favorites (user_id, media_id, created_at) VALUES (?, ?, ?);",
      );
      insertFavorite.run("user-1", mediaId, now);
      expect(() => insertFavorite.run("user-1", mediaId, now)).toThrow(
        /UNIQUE/,
      );
      expect(() =>
        insertFavorite.run(
          "user-1",
          "00000000-0000-4000-8000-000000000099",
          now,
        ),
      ).toThrow(/FOREIGN KEY/);
      database.close();

      database = new Database({ filename });
      expect(
        database
          .prepare("SELECT COUNT(*) AS count FROM schema_migrations;")
          .get(),
      ).toMatchObject({ count: 3 });
    } finally {
      database?.close();
      await rm(directory, { recursive: true, force: true });
    }
  });
});
