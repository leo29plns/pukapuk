import { Injectable } from "@nestjs/common";
import type { SortOrder } from "@pukapuk/contract/catalog";
import { and, asc, count, desc, eq, isNull, sql } from "drizzle-orm";
import { albums, media } from "../../../database/schema/catalog.js";
import { DatabaseTransactionHost } from "../../../database/transaction-host.js";
import type {
  AlbumOverview,
  AlbumRecord,
  MediaRecord,
  NewAlbumRecord,
} from "../../domain/entities/gallery.js";
import { AlbumRepository } from "../../domain/ports/album-repository.js";
import {
  albumColumns,
  mediaColumns,
  mediaOrder,
  toAlbumRecord,
  toMediaRecord,
} from "./records.js";

@Injectable()
export class DrizzleAlbumRepository extends AlbumRepository {
  constructor(private readonly txHost: DatabaseTransactionHost) {
    super();
  }

  listOverviews(): AlbumOverview[] {
    const counts = new Map(
      this.txHost.tx
        .select({ albumId: media.albumId, total: count() })
        .from(media)
        .groupBy(media.albumId)
        .all()
        .map((row) => [row.albumId, row.total]),
    );
    return this.txHost.tx
      .select(albumColumns)
      .from(albums)
      .orderBy(asc(albums.createdAt), asc(albums.id))
      .all()
      .map(toAlbumRecord)
      .map((album) => ({
        album,
        cover: this.findCover(album),
        mediaCount: counts.get(album.id) ?? 0,
      }));
  }

  findAlbumById(albumId: string): AlbumRecord | null {
    const row = this.txHost.tx
      .select(albumColumns)
      .from(albums)
      .where(eq(albums.id, albumId))
      .get();
    return row === undefined ? null : toAlbumRecord(row);
  }

  findAlbumBySourceDir(sourceDir: string): AlbumRecord | null {
    const row = this.txHost.tx
      .select(albumColumns)
      .from(albums)
      .where(eq(albums.sourceDir, sourceDir))
      .get();
    return row === undefined ? null : toAlbumRecord(row);
  }

  create(album: NewAlbumRecord): void {
    this.txHost.tx
      .insert(albums)
      .values({ ...album, coverMediaId: null })
      .run();
  }

  rename(albumId: string, title: string): void {
    this.txHost.tx
      .update(albums)
      .set({ title })
      .where(eq(albums.id, albumId))
      .run();
  }

  setSortOrder(albumId: string, sortOrder: SortOrder): void {
    this.txHost.tx
      .update(albums)
      .set({ sortOrder })
      .where(eq(albums.id, albumId))
      .run();
  }

  setNote(albumId: string, note: string | null): void {
    this.txHost.tx
      .update(albums)
      .set({ note })
      .where(eq(albums.id, albumId))
      .run();
  }

  setCoverMedia(albumId: string, mediaId: string | null): void {
    this.txHost.tx
      .update(albums)
      .set({ coverMediaId: mediaId })
      .where(eq(albums.id, albumId))
      .run();
  }

  setCoverMediaIfMissing(albumId: string, mediaId: string): void {
    this.txHost.tx
      .update(albums)
      .set({ coverMediaId: mediaId })
      .where(and(eq(albums.id, albumId), isNull(albums.coverMediaId)))
      .run();
  }

  delete(albumId: string): void {
    this.txHost.tx.delete(albums).where(eq(albums.id, albumId)).run();
  }

  /** Same rule as `selectCover`, without loading the whole album. */
  private findCover(album: AlbumRecord): MediaRecord | null {
    const row = this.txHost.tx
      .select(mediaColumns)
      .from(media)
      .where(and(eq(media.albumId, album.id), eq(media.status, "ready")))
      .orderBy(
        desc(sql`${media.id} = ${album.coverMediaId ?? ""}`),
        ...mediaOrder(album.sortOrder),
      )
      .limit(1)
      .get();
    return row === undefined ? null : toMediaRecord(row);
  }
}
