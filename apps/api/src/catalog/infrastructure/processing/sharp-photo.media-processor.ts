import { readdir } from "node:fs/promises";
import { extname, join } from "node:path";

import { Inject, Injectable } from "@nestjs/common";
import type { ConfigType } from "@nestjs/config";
import type { MediaMetadata } from "@pukapuk/contract/catalog";
import sharp from "sharp";

import { mediaConfig } from "../../../config/media.config.js";
import type {
  ProcessedMedia,
  ProcessingPaths,
} from "../../domain/entities/gallery.js";
import { PhotoMediaProcessor } from "../../domain/ports/media-processor.js";
import { BinaryRunner } from "./binary-runner.js";
import { describePhoto } from "./media-metadata.js";
import { writeThumbnail } from "./thumbnail.js";

const applyOrientation = (
  image: ReturnType<typeof sharp>,
  orientation: number | undefined,
): ReturnType<typeof sharp> => {
  const angle =
    orientation === 5 || orientation === 6
      ? 90
      : orientation === 3 || orientation === 4
        ? 180
        : orientation === 7 || orientation === 8
          ? 270
          : 0;
  const rotated = image.rotate(angle);
  return orientation !== undefined && [2, 4, 5, 7].includes(orientation)
    ? rotated.flop()
    : rotated;
};

@Injectable()
export class SharpPhotoMediaProcessor extends PhotoMediaProcessor {
  constructor(
    private readonly binaries: BinaryRunner,
    @Inject(mediaConfig.KEY) config: ConfigType<typeof mediaConfig>,
  ) {
    super();
    sharp.concurrency(config.conversionThreads);
  }

  async process(
    sourcePath: string,
    paths: ProcessingPaths,
    signal?: AbortSignal,
  ): Promise<ProcessedMedia> {
    const metadata = await sharp(sourcePath).metadata();
    const inputPath = this.isHeic(sourcePath)
      ? await this.convertHeic(sourcePath, paths.workDir, signal)
      : sourcePath;
    const oriented = applyOrientation(sharp(inputPath), metadata.orientation);
    // One after the other: both at once would use two cores.
    await oriented
      .clone()
      .resize({
        width: 2048,
        height: 2048,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 82 })
      .toFile(paths.displayPath);
    await writeThumbnail(oriented.clone(), paths.thumbnailPath);

    return {
      width: metadata.autoOrient.width,
      height: metadata.autoOrient.height,
      durationMs: null,
      ...(await describePhoto(sourcePath)),
    };
  }

  async readMetadata(sourcePath: string): Promise<MediaMetadata> {
    return (await describePhoto(sourcePath)).metadata;
  }

  private isHeic(sourcePath: string): boolean {
    return [".heic", ".heif"].includes(extname(sourcePath).toLowerCase());
  }

  private async convertHeic(
    sourcePath: string,
    workDir: string,
    signal: AbortSignal | undefined,
  ): Promise<string> {
    const convertedPath = join(workDir, "converted.png");
    await this.binaries.run(
      "heif-convert",
      [sourcePath, convertedPath],
      signal,
    );
    // A file with several images gives numbered outputs, starting at 1.
    const images = await readdir(workDir);
    return images.includes("converted.png")
      ? convertedPath
      : join(workDir, "converted-1.png");
  }
}
