import { Injectable } from "@nestjs/common";
import type { MediaMetadata, SortOrder } from "@pukapuk/contract/catalog";
import { and, asc, eq, inArray, isNull, max } from "drizzle-orm";
import { media } from "../../../database/schema/catalog.js";
import { DatabaseTransactionHost } from "../../../database/transaction-host.js";
import type {
  MediaRecord,
  MediaStatus,
  NewMediaRecord,
  ProcessedMedia,
} from "../../domain/entities/gallery.js";
import { MediaRepository } from "../../domain/ports/media-repository.js";
import { mediaColumns, mediaOrder, toMediaRecord } from "./records.js";

@Injectable()
export class DrizzleMediaRepository extends MediaRepository {
  constructor(private readonly txHost: DatabaseTransactionHost) {
    super();
  }

  listMediaByAlbum(
    albumId: string,
    sortOrder: SortOrder = "oldest-first",
  ): MediaRecord[] {
    return this.txHost.tx
      .select(mediaColumns)
      .from(media)
      .where(eq(media.albumId, albumId))
      .orderBy(...mediaOrder(sortOrder))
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
    const row = this.txHost.tx
      .select({ last: max(media.position) })
      .from(media)
      .where(eq(media.albumId, albumId))
      .get();
    return (row?.last ?? -1) + 1;
  }

  listMediaByStatus(status: MediaStatus): MediaRecord[] {
    return this.txHost.tx
      .select(mediaColumns)
      .from(media)
      .where(eq(media.status, status))
      .orderBy(asc(media.createdAt), asc(media.id))
      .all()
      .map(toMediaRecord);
  }

  listMediaWithoutMetadata(): MediaRecord[] {
    return this.txHost.tx
      .select(mediaColumns)
      .from(media)
      .where(and(eq(media.status, "ready"), isNull(media.metadata)))
      .orderBy(asc(media.createdAt), asc(media.id))
      .all()
      .map(toMediaRecord);
  }

  setMetadata(id: string, metadata: MediaMetadata): void {
    this.txHost.tx
      .update(media)
      .set({ metadata })
      .where(eq(media.id, id))
      .run();
  }

  setCaption(id: string, caption: string | null): void {
    this.txHost.tx.update(media).set({ caption }).where(eq(media.id, id)).run();
  }

  listMediaByIds(ids: readonly string[]): MediaRecord[] {
    const byId = new Map(
      this.txHost.tx
        .select(mediaColumns)
        .from(media)
        .where(inArray(media.id, [...ids]))
        .all()
        .map(toMediaRecord)
        .map((record) => [record.id, record]),
    );
    return ids.flatMap((id) => byId.get(id) ?? []);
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
        metadata: processed.metadata,
        status: "ready",
        processingError: null,
      })
      .where(eq(media.id, id))
      .run();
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
