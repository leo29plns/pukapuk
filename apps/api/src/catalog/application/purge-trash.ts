import { readdir, rm, stat } from "node:fs/promises";
import { join } from "node:path";

import { Injectable } from "@nestjs/common";

import { LibraryPaths } from "../domain/ports/library-paths.js";

export interface PurgeTrashReport {
  purged: number;
}

/** Permanently removes what was deleted before the minimum age. */
@Injectable()
export class PurgeTrash {
  constructor(private readonly paths: LibraryPaths) {}

  async execute(
    olderThanMs: number,
    now = Date.now(),
  ): Promise<PurgeTrashReport> {
    const threshold = now - olderThanMs;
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
      // Moving a file updates its change time but keeps its modification time,
      // which may be years older than the deletion.
      const { ctimeMs } = await stat(path);
      if (ctimeMs > threshold) {
        continue;
      }
      await rm(path, { recursive: true, force: true });
      purged += 1;
    }
    return { purged };
  }
}
