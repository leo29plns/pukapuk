import { join } from "node:path";

import type { ConfigType } from "@nestjs/config";
import { LocalDisk, S3Disk, type StorageDisk } from "@nestjs/storage";

import type { storageConfig } from "../../../config/storage.config.js";
import type { LibraryMigration } from "../../domain/ports/library-migration.js";
import type { LibraryStorage } from "../../domain/ports/library-storage.js";
import { BucketLibraryMigration } from "./bucket-library.migration.js";
import {
  BucketLibraryStorage,
  DERIVED_PREFIX,
} from "./bucket-library.storage.js";
import type { LibraryPaths } from "./library-paths.js";
import { LocalLibraryStorage } from "./local-library.storage.js";

type StorageConfig = ConfigType<typeof storageConfig>;

/** Serves the converted files to the browser. */
export function createDerivedDisk({ dataDir, s3 }: StorageConfig): StorageDisk {
  return s3 === null
    ? new LocalDisk({ root: join(dataDir, "derived") })
    : new S3Disk({ ...s3, prefix: DERIVED_PREFIX });
}

/**
 * Lets the originals be downloaded. The module keeps a folder of its own at the
 * root of a disk: under `library`, it would pass for an album.
 */
export function createLibraryDisk({ dataDir, s3 }: StorageConfig): StorageDisk {
  return s3 === null ? new LocalDisk({ root: dataDir }) : new S3Disk(s3);
}

export function createLibraryStorage(
  { s3 }: StorageConfig,
  paths: LibraryPaths,
): LibraryStorage {
  return s3 === null
    ? new LocalLibraryStorage(paths)
    : new BucketLibraryStorage(new S3Disk(s3), paths);
}

export function createLibraryMigration({
  dataDir,
  s3,
}: StorageConfig): LibraryMigration {
  return new BucketLibraryMigration(
    s3 === null ? null : new S3Disk(s3),
    dataDir,
  );
}
