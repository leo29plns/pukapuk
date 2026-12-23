import type { MediaRecord } from "../entities/gallery.js";

/** Filesystem locations used by import and media delivery. */
export abstract class LibraryPaths {
  abstract get libraryDir(): string;
  abstract get derivedDir(): string;
  abstract get trashDir(): string;
  abstract get uploadDir(): string;
  abstract displayFilename(id: string, kind: MediaRecord["kind"]): string;
  abstract thumbnailFilename(id: string): string;
}
