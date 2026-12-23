import type { MediaRecord } from "../entities/gallery.js";

export interface DetectedMedia {
  kind: MediaRecord["kind"];
  extension: string;
}

export interface TrashMove {
  from: string;
  to: string;
}

export abstract class MediaUploadStorage {
  abstract inspect(path: string): Promise<DetectedMedia>;
  abstract hash(path: string): Promise<string>;
  abstract moveToAlbum(
    path: string,
    sourceDir: string,
    id: string,
    extension: string,
  ): Promise<string>;
  abstract moveToTrash(paths: readonly string[]): Promise<TrashMove[]>;
  abstract restoreFromTrash(moves: readonly TrashMove[]): Promise<void>;
  abstract remove(path: string): Promise<void>;
}
