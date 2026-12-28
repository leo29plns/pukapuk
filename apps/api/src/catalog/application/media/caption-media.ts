import { Injectable } from "@nestjs/common";

import type { MediaRecord } from "../../domain/entities/gallery.js";
import { MediaRepository } from "../../domain/ports/media-repository.js";
import { GetMedia } from "./get-media.js";

/** Writes the caption of a medium, or removes it. */
@Injectable()
export class CaptionMedia {
  constructor(
    private readonly getMedia: GetMedia,
    private readonly media: MediaRepository,
  ) {}

  execute(id: string, caption: string | null): MediaRecord {
    const media = this.getMedia.execute(id);
    this.media.setCaption(id, caption);
    return { ...media, caption };
  }
}
