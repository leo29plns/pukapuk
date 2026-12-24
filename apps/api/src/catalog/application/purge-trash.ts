import { readdir, rm, stat } from "node:fs/promises";
import { join } from "node:path";

import { Injectable } from "@nestjs/common";

import { LibraryPaths } from "../domain/ports/library-paths.js";

export interface PurgeTrashReport {
  purged: number;
}

@Injectable()
export class PurgeTrash {
  constructor(private readonly paths: LibraryPaths) {}

  async execute(olderThanMs: number): Promise<PurgeTrashReport> {
    const threshold = Date.now() - olderThanMs;
    let names: string[];
    try {
      names = await readdir(this.paths.trashDir);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") {
        return { purged: 0 };
      }
      throw error;
    }
    let purged = 0;
    for (const name of names) {
      const path = join(this.paths.trashDir, name);
      const details = await stat(path);
      if (details.mtimeMs > threshold) {
        continue;
      }
      await rm(path, { recursive: true, force: true });
      purged += 1;
    }
    return { purged };
  }
}
