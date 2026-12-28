import {
  mediaMetadataSchema,
  type SortOrder,
  sortOrderSchema,
} from "@pukapuk/contract/catalog";
import { asc, desc, type SQL, sql } from "drizzle-orm";
import { z } from "zod";

import { albums, media } from "../../../database/schema/catalog.js";
import type {
  AlbumRecord,
  MediaRecord,
} from "../../domain/entities/gallery.js";

const albumRowSchema = z.object({
  id: z.uuid(),
  title: z.string().min(1),
  sourceDir: z.string().min(1),
  coverMediaId: z.uuid().nullable(),
  createdAt: z.iso.datetime({ offset: true }),
  sortOrder: sortOrderSchema,
  note: z.string().nullable(),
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
  metadata: mediaMetadataSchema.nullable(),
  position: z.number().int().nonnegative(),
  createdAt: z.iso.datetime({ offset: true }),
  status: z.enum(["processing", "ready", "failed"]).default("ready"),
  processingError: z.string().nullable().default(null),
  caption: z.string().nullable(),
});

export const albumColumns = {
  id: albums.id,
  title: albums.title,
  sourceDir: albums.sourceDir,
  coverMediaId: albums.coverMediaId,
  createdAt: albums.createdAt,
  sortOrder: albums.sortOrder,
  note: albums.note,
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
  metadata: media.metadata,
  position: media.position,
  createdAt: media.createdAt,
  status: media.status,
  processingError: media.processingError,
  caption: media.caption,
};

/** Order of the media of an album; the date of arrival stands for a missing one. */
export function mediaOrder(sortOrder: SortOrder): SQL[] {
  const direction = sortOrder === "oldest-first" ? asc : desc;
  return [
    direction(sql`coalesce(${media.takenAt}, ${media.createdAt})`),
    direction(media.position),
    direction(media.id),
  ];
}

export const toAlbumRecord = (row: unknown): AlbumRecord =>
  albumRowSchema.parse(row);

export const toMediaRecord = (row: unknown): MediaRecord =>
  mediaRowSchema.parse(row);
