import { Injectable } from "@nestjs/common";
import { z } from "zod";

import { Database } from "../database/database.js";
import type { GalleryStore } from "./gallery.store.js";
import type {
  AlbumRecord,
  MediaRecord,
  NewAlbumRecord,
  NewMediaRecord,
} from "./gallery-records.js";

const albumRowSchema = z.object({
  id: z.uuid(),
  title: z.string().min(1),
  slug: z.string().min(1),
  sourceDir: z.string().min(1),
  coverMediaId: z.uuid().nullable(),
  createdAt: z.iso.datetime({ offset: true }),
});

const mediaRowSchema = z.object({
  id: z.uuid(),
  albumId: z.uuid(),
  kind: z.enum(["photo", "video"]),
  contentHash: z.string().length(64),
  sourcePath: z.string().min(1),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  durationMs: z.number().int().nonnegative().nullable(),
  takenAt: z.iso.datetime({ offset: true }).nullable(),
  position: z.number().int().nonnegative(),
  createdAt: z.iso.datetime({ offset: true }),
});

const ALBUM_COLUMNS =
  "id, title, slug, source_dir AS sourceDir, cover_media_id AS coverMediaId, created_at AS createdAt";
const MEDIA_COLUMNS =
  "media.id, media.album_id AS albumId, media.kind, media.content_hash AS contentHash, media.source_path AS sourcePath, media.width, media.height, media.duration_ms AS durationMs, media.taken_at AS takenAt, media.position, media.created_at AS createdAt";

@Injectable()
export class SqliteGalleryStore implements GalleryStore {
  constructor(private readonly database: Database) {}

  listAlbums(): AlbumRecord[] {
    return this.database
      .prepare(`SELECT ${ALBUM_COLUMNS} FROM albums ORDER BY created_at, id;`)
      .all()
      .map((row) => albumRowSchema.parse(row));
  }

  findAlbumBySlug(slug: string): AlbumRecord | null {
    const row = this.database
      .prepare(`SELECT ${ALBUM_COLUMNS} FROM albums WHERE slug = ?;`)
      .get(slug);
    return row === undefined ? null : albumRowSchema.parse(row);
  }

  findAlbumBySourceDir(sourceDir: string): AlbumRecord | null {
    const row = this.database
      .prepare(`SELECT ${ALBUM_COLUMNS} FROM albums WHERE source_dir = ?;`)
      .get(sourceDir);
    return row === undefined ? null : albumRowSchema.parse(row);
  }

  createAlbum(album: NewAlbumRecord): void {
    this.database
      .prepare(
        "INSERT INTO albums (id, title, slug, source_dir, cover_media_id, created_at) VALUES (?, ?, ?, ?, NULL, ?);",
      )
      .run(album.id, album.title, album.slug, album.sourceDir, album.createdAt);
  }

  setCoverMediaIfMissing(albumId: string, mediaId: string): void {
    this.database
      .prepare(
        "UPDATE albums SET cover_media_id = ? WHERE id = ? AND cover_media_id IS NULL;",
      )
      .run(mediaId, albumId);
  }

  listMedia(): MediaRecord[] {
    return this.database
      .prepare(
        `SELECT ${MEDIA_COLUMNS} FROM media ORDER BY album_id, position, created_at, id;`,
      )
      .all()
      .map((row) => mediaRowSchema.parse(row));
  }

  listMediaByAlbum(albumId: string): MediaRecord[] {
    return this.database
      .prepare(
        `SELECT ${MEDIA_COLUMNS} FROM media WHERE album_id = ? ORDER BY position, created_at, id;`,
      )
      .all(albumId)
      .map((row) => mediaRowSchema.parse(row));
  }

  listFavoriteMedia(userId: string): MediaRecord[] {
    return this.database
      .prepare(
        `SELECT ${MEDIA_COLUMNS} FROM media INNER JOIN favorites ON favorites.media_id = media.id WHERE favorites.user_id = ? ORDER BY favorites.created_at, media.id;`,
      )
      .all(userId)
      .map((row) => mediaRowSchema.parse(row));
  }

  findMediaById(id: string): MediaRecord | null {
    const row = this.database
      .prepare(`SELECT ${MEDIA_COLUMNS} FROM media WHERE id = ?;`)
      .get(id);
    return row === undefined ? null : mediaRowSchema.parse(row);
  }

  findMediaByHash(albumId: string, contentHash: string): MediaRecord | null {
    const row = this.database
      .prepare(
        `SELECT ${MEDIA_COLUMNS} FROM media WHERE album_id = ? AND content_hash = ?;`,
      )
      .get(albumId, contentHash);
    return row === undefined ? null : mediaRowSchema.parse(row);
  }

  createMedia(media: NewMediaRecord): void {
    this.database
      .prepare(
        "INSERT INTO media (id, album_id, kind, content_hash, source_path, width, height, duration_ms, taken_at, position, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);",
      )
      .run(
        media.id,
        media.albumId,
        media.kind,
        media.contentHash,
        media.sourcePath,
        media.width,
        media.height,
        media.durationMs,
        media.takenAt,
        media.position,
        media.createdAt,
      );
  }

  nextPosition(albumId: string): number {
    const row = this.database
      .prepare(
        "SELECT COALESCE(MAX(position) + 1, 0) AS position FROM media WHERE album_id = ?;",
      )
      .get(albumId);
    return z.object({ position: z.number().int().nonnegative() }).parse(row)
      .position;
  }

  listFavoriteIds(userId: string): Set<string> {
    const rows = this.database
      .prepare("SELECT media_id AS mediaId FROM favorites WHERE user_id = ?;")
      .all(userId);
    return new Set(
      rows.map((row) => z.object({ mediaId: z.uuid() }).parse(row).mediaId),
    );
  }

  setFavorite(userId: string, mediaId: string, favorite: boolean): void {
    if (favorite) {
      this.database
        .prepare(
          "INSERT INTO favorites (user_id, media_id, created_at) VALUES (?, ?, ?) ON CONFLICT (user_id, media_id) DO NOTHING;",
        )
        .run(userId, mediaId, new Date().toISOString());
      return;
    }

    this.database
      .prepare("DELETE FROM favorites WHERE user_id = ? AND media_id = ?;")
      .run(userId, mediaId);
  }
}
