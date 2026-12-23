import { join } from "node:path";

import { Injectable } from "@nestjs/common";

import { AppConfig } from "../../config/app-config.js";
import type { MediaRecord } from "../domain/entities/gallery.js";
import { LibraryPaths } from "../domain/ports/library-paths.js";

@Injectable()
export class LocalLibraryPaths extends LibraryPaths {
  constructor(private readonly config: AppConfig) {
    super();
  }

  get libraryDir(): string {
    return join(this.config.dataDir, "library");
  }

  get derivedDir(): string {
    return join(this.config.dataDir, "derived");
  }

  displayFilename(id: string, kind: MediaRecord["kind"]): string {
    return join(this.derivedDir, `${id}.${kind === "photo" ? "webp" : "mp4"}`);
  }

  thumbnailFilename(id: string): string {
    return join(this.derivedDir, `${id}-thumbnail.webp`);
  }
}
