import type { MediaKind } from "../entities/gallery.js";

export interface DetectedMedia {
  kind: MediaKind;
  extension: string;
}

/** Files that only exist on the server: received uploads and running conversions. */
export abstract class WorkFiles {
  /** Identifies a file from its content, never from its name. */
  abstract inspect(path: string): Promise<DetectedMedia>;
  abstract hash(path: string): Promise<string>;
  abstract remove(path: string): Promise<void>;
  /** Removes received files abandoned by an interrupted process. */
  abstract removeStaleUploads(olderThanMs: number): Promise<void>;
  /** Gives a directory that disappears once `use` settles. */
  abstract useDirectory<T>(
    id: string,
    use: (path: string) => Promise<T>,
  ): Promise<T>;
}
