import { join } from "node:path";

import { Inject, Injectable } from "@nestjs/common";
import type { ConfigType } from "@nestjs/config";

import { storageConfig } from "../../config/storage.config.js";
import { type MediaKind, mediaFilename } from "../domain/entities/gallery.js";
import { LibraryPaths } from "../domain/ports/library-paths.js";

@Injectable()
export class LocalLibraryPaths extends LibraryPaths {
  constructor(
    @Inject(storageConfig.KEY)
    private readonly config: ConfigType<typeof storageConfig>,
  ) {
    super();
  }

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

  displayFilename(id: string, kind: MediaKind): string {
    return join(this.derivedDir, mediaFilename({ id, kind }, "file"));
  }

  thumbnailFilename(id: string): string {
    return join(
      this.derivedDir,
      mediaFilename({ id, kind: "photo" }, "thumbnail"),
    );
  }
}
