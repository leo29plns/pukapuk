import { join } from "node:path";

import { Injectable } from "@nestjs/common";

import { AppConfig } from "../config/app-config.js";

@Injectable()
export class LibraryPaths {
  constructor(private readonly config: AppConfig) {}

  get libraryDir(): string {
    return join(this.config.dataDir, "library");
  }

  get derivedDir(): string {
    return join(this.config.dataDir, "derived");
  }

  displayFilename(id: string, kind: "photo" | "video"): string {
    return join(this.derivedDir, `${id}.${kind === "photo" ? "webp" : "mp4"}`);
  }

  thumbnailFilename(id: string): string {
    return join(this.derivedDir, `${id}-thumbnail.webp`);
  }
}
