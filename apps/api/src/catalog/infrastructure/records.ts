import { z } from "zod";

import { albums, media } from "../../database/schema/catalog.js";
import type { AlbumRecord, MediaRecord } from "../domain/entities/gallery.js";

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
  status: z.enum(["processing", "ready", "failed"]).default("ready"),
  processingError: z.string().nullable().default(null),
});

export const albumColumns = {
  id: albums.id,
  title: albums.title,
  slug: albums.slug,
  sourceDir: albums.sourceDir,
  coverMediaId: albums.coverMediaId,
  createdAt: albums.createdAt,
};

export const mediaColumns = {
  id: media.id,
  albumId: media.albumId,
  kind: media.kind,
  contentHash: media.contentHash,
  sourcePath: media.sourcePath,
  width: media.width,
  height: media.height,
  durationMs: media.durationMs,
  takenAt: media.takenAt,
  position: media.position,
  createdAt: media.createdAt,
  status: media.status,
  processingError: media.processingError,
};

export const toAlbumRecord = (row: unknown): AlbumRecord =>
  albumRowSchema.parse(row);

export const toMediaRecord = (row: unknown): MediaRecord =>
  mediaRowSchema.parse(row);
