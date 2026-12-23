import { Injectable } from "@nestjs/common";
import { and, asc, eq } from "drizzle-orm";
import { media } from "../../database/schema/catalog.js";
import { DatabaseTransactionHost } from "../../database/transaction-host.js";
import type {
  MediaRecord,
  NewMediaRecord,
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
    this.txHost.tx.insert(media).values(record).run();
  }

  nextPosition(albumId: string): number {
    const rows = this.txHost.tx
      .select({ position: media.position })
      .from(media)
      .where(eq(media.albumId, albumId))
      .all();
    return rows.reduce((next, row) => Math.max(next, row.position + 1), 0);
  }
}
