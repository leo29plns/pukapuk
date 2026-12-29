import { join } from "node:path";

import { Inject, Injectable } from "@nestjs/common";
import type { ConfigType } from "@nestjs/config";

import { storageConfig } from "../../../config/storage.config.js";

/** Directories of the data volume. */
@Injectable()
export class LibraryPaths {
  constructor(
    @Inject(storageConfig.KEY)
    private readonly config: ConfigType<typeof storageConfig>,
  ) {}

  get libraryDir(): string {
    return join(this.config.dataDir, "library");
  }

  get derivedDir(): string {
    return join(this.config.dataDir, "derived");
  }

  get trashDir(): string {
    return join(this.config.dataDir, "trash");
  }

  get uploadDir(): string {
    return join(this.config.dataDir, "uploads");
  }
}
