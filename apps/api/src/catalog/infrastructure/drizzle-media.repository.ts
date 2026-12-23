import { Injectable } from "@nestjs/common";
import { and, asc, eq, isNull } from "drizzle-orm";
import { albums, media } from "../../database/schema/catalog.js";
import { DatabaseTransactionHost } from "../../database/transaction-host.js";
import type {
  MediaRecord,
  NewMediaRecord,
  ProcessedMedia,
} from "../domain/entities/gallery.js";
import { MediaRepository } from "../domain/ports/media-repository.js";
import { mediaColumns, toMediaRecord } from "./records.js";

@Injectable()
export class DrizzleMediaRepository extends MediaRepository {
  constructor(private readonly txHost: DatabaseTransactionHost) {
    super();
  }

  listMedia(): MediaRecord[] {
    return this.txHost.tx
      .select(mediaColumns)
      .from(media)
      .orderBy(
        asc(media.albumId),
        asc(media.position),
        asc(media.createdAt),
        asc(media.id),
      )
      .all()
      .map(toMediaRecord);
  }

  listMediaByAlbum(albumId: string): MediaRecord[] {
    return this.txHost.tx
      .select(mediaColumns)
      .from(media)
      .where(eq(media.albumId, albumId))
      .orderBy(asc(media.position), asc(media.createdAt), asc(media.id))
      .all()
      .map(toMediaRecord);
  }

  findMediaById(id: string): MediaRecord | null {
    const row = this.txHost.tx
      .select(mediaColumns)
      .from(media)
      .where(eq(media.id, id))
      .get();
    return row === undefined ? null : toMediaRecord(row);
  }

  findMediaByHash(albumId: string, contentHash: string): MediaRecord | null {
    const row = this.txHost.tx
      .select(mediaColumns)
      .from(media)
      .where(
        and(eq(media.albumId, albumId), eq(media.contentHash, contentHash)),
      )
      .get();
    return row === undefined ? null : toMediaRecord(row);
  }

  create(record: NewMediaRecord): void {
    this.txHost.tx
      .insert(media)
      .values({
        ...record,
        status: record.status ?? "ready",
        processingError: record.processingError ?? null,
      })
      .run();
  }

  nextPosition(albumId: string): number {
    const rows = this.txHost.tx
      .select({ position: media.position })
      .from(media)
      .where(eq(media.albumId, albumId))
      .all();
    return rows.reduce((next, row) => Math.max(next, row.position + 1), 0);
  }

  listProcessing(): MediaRecord[] {
    return this.txHost.tx
      .select(mediaColumns)
      .from(media)
      .where(eq(media.status, "processing"))
      .all()
      .map(toMediaRecord);
  }

  markProcessing(id: string): void {
    this.txHost.tx
      .update(media)
      .set({ status: "processing", processingError: null })
      .where(eq(media.id, id))
      .run();
  }

  markReady(id: string, processed: ProcessedMedia): void {
    this.txHost.tx
      .update(media)
      .set({
        width: processed.width,
        height: processed.height,
        durationMs: processed.durationMs,
        takenAt: processed.takenAt,
        status: "ready",
        processingError: null,
      })
      .where(eq(media.id, id))
      .run();
    const record = this.findMediaById(id);
    if (record !== null) {
      this.txHost.tx
        .update(albums)
        .set({ coverMediaId: id })
        .where(and(eq(albums.id, record.albumId), isNull(albums.coverMediaId)))
        .run();
    }
  }

  markFailed(id: string, error: string): void {
    this.txHost.tx
      .update(media)
      .set({ status: "failed", processingError: error })
      .where(eq(media.id, id))
      .run();
  }

  delete(id: string): void {
    this.txHost.tx.delete(media).where(eq(media.id, id)).run();
  }
}
