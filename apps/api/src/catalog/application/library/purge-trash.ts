import { Injectable } from "@nestjs/common";

import { LibraryStorage } from "../../domain/ports/library-storage.js";

export interface PurgeTrashReport {
  purged: number;
}

/** Permanently removes what was deleted before the minimum age. */
@Injectable()
export class PurgeTrash {
  constructor(private readonly library: LibraryStorage) {}

  async execute(
    olderThanMs: number,
    now = Date.now(),
  ): Promise<PurgeTrashReport> {
    return {
      purged: await this.library.purgeTrash(new Date(now - olderThanMs)),
    };
  }
}
