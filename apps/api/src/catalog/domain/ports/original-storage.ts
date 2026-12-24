import type {
  AlbumRecord,
  MediaKind,
  MediaRecord,
} from "../entities/gallery.js";

export interface DetectedMedia {
  kind: MediaKind;
  extension: string;
}

export interface TrashMove {
  from: string;
  to: string;
}

/** Storage port for originals and for the trash that receives deleted files. */
export abstract class OriginalStorage {
  /** Identifies a file from its content, never from its name. */
  abstract inspect(path: string): Promise<DetectedMedia>;
  abstract hash(path: string): Promise<string>;
  /** Moves a received file to its library-relative destination. */
  abstract store(path: string, sourcePath: string): Promise<void>;
  /** Moves everything or nothing; the result can undo the operation. */
  abstract trashMedia(media: MediaRecord): Promise<TrashMove[]>;
  abstract trashAlbum(
    album: AlbumRecord,
    media: readonly MediaRecord[],
  ): Promise<TrashMove[]>;
  abstract restore(moves: readonly TrashMove[]): Promise<void>;
  abstract remove(path: string): Promise<void>;
  /** Removes received files abandoned by an interrupted process. */
  abstract removeStaleUploads(olderThanMs: number): Promise<void>;
}
