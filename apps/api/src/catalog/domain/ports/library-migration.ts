export interface MigrationReport {
  copied: number;
  /** Already in the bucket. */
  kept: number;
  /** Removed from the data volume. */
  removed: number;
  failed: number;
}

export interface MigrationOptions {
  /** Frees the data volume, once every file is known to be in the bucket. */
  removeLocal: boolean;
  /** Told about the progress and about each file that could not be copied. */
  onMessage: (message: string) => void;
}

/** Moves the library from the data volume to the bucket. */
export abstract class LibraryMigration {
  abstract migrate(options: MigrationOptions): Promise<MigrationReport>;
}
