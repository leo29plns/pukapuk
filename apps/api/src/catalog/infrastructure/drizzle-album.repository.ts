import { Injectable } from "@nestjs/common";
import { and, asc, eq, isNull } from "drizzle-orm";
import { albums } from "../../database/schema/catalog.js";
import { DatabaseTransactionHost } from "../../database/transaction-host.js";
import type {
  AlbumRecord,
  NewAlbumRecord,
} from "../domain/entities/gallery.js";
import { AlbumRepository } from "../domain/ports/album-repository.js";
import { albumColumns, toAlbumRecord } from "./records.js";

@Injectable()
export class DrizzleAlbumRepository extends AlbumRepository {
  constructor(private readonly txHost: DatabaseTransactionHost) {
    super();
  }

  listAlbums(): AlbumRecord[] {
    return this.txHost.tx
      .select(albumColumns)
      .from(albums)
      .orderBy(asc(albums.createdAt), asc(albums.id))
      .all()
      .map(toAlbumRecord);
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
}
