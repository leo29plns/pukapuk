import { Injectable } from "@nestjs/common";
import type { MediaRecord } from "../../domain/entities/gallery.js";
import { ProcessPendingMedia } from "../processing/process-pending-media.js";
import { GetMedia } from "./get-media.js";

/** Converts a failed medium again from its original; other media are unchanged. */
@Injectable()
export class RetryMedia {
  constructor(
    private readonly getMedia: GetMedia,
    private readonly pending: ProcessPendingMedia,
  ) {}

  execute(id: string): MediaRecord {
    if (this.getMedia.execute(id).status === "failed") {
      this.pending.submit(id);
    }
    return this.getMedia.execute(id);
  }
}
