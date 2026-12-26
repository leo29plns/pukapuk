import type {
  AlbumRecord,
  MediaRecord,
  ProcessingPaths,
} from "../entities/gallery.js";

export interface TrashMove {
  from: string;
  to: string;
}

/** Where originals, converted files and the trash live. */
export abstract class LibraryStorage {
  /** Names of the album folders. */
  abstract listAlbums(): Promise<string[]>;
  /** Names of the files directly inside an album folder. */
  abstract listFiles(sourceDir: string): Promise<string[]>;
  /** Moves a received file to its library-relative destination. */
  abstract store(path: string, sourcePath: string): Promise<void>;
  /** Gives the original as a local file, only valid until `use` settles. */
  abstract useOriginal<T>(
    sourcePath: string,
    use: (path: string) => Promise<T>,
    signal?: AbortSignal,
  ): Promise<T>;
  /** Makes the converted files of a medium readable. */
  abstract publish(
    media: Pick<MediaRecord, "id" | "kind">,
    files: ProcessingPaths,
  ): Promise<void>;
  abstract unpublish(media: Pick<MediaRecord, "id" | "kind">): Promise<void>;
  /** Moves everything or nothing; the result can undo the operation. */
  abstract trashMedia(media: MediaRecord): Promise<TrashMove[]>;
  abstract trashAlbum(
    album: AlbumRecord,
    media: readonly MediaRecord[],
  ): Promise<TrashMove[]>;
  abstract restore(moves: readonly TrashMove[]): Promise<void>;
  /**
   * Permanently removes what was deleted before the threshold.
   *
   * @returns the number of deleted items.
   */
  abstract purgeTrash(threshold: Date): Promise<number>;
}
