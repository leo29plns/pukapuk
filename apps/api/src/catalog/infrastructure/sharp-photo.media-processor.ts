import { mkdir } from "node:fs/promises";
import { extname, join } from "node:path";

import { Injectable } from "@nestjs/common";
import sharp from "sharp";

import type {
  ProcessedMedia,
  ProcessingPaths,
} from "../domain/entities/gallery.js";
import { PhotoMediaProcessor } from "../domain/ports/media-processor.js";
import { BinaryRunner } from "./binary-runner.js";
import { photoTakenAt } from "./media-metadata.js";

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
  constructor(private readonly binaries: BinaryRunner) {
    super();
  }

  async process(
    sourcePath: string,
    paths: ProcessingPaths,
  ): Promise<ProcessedMedia> {
    await mkdir(paths.workDir, { recursive: true });
    const metadata = await sharp(sourcePath).metadata();
    const inputPath = this.isHeic(sourcePath)
      ? await this.convertHeic(sourcePath, paths.workDir)
      : sourcePath;
    const display = applyOrientation(sharp(inputPath), metadata.orientation)
      .resize({
        width: 2048,
        height: 2048,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 82 });
    const thumbnail = applyOrientation(sharp(inputPath), metadata.orientation)
      .resize({
        width: 512,
        height: 512,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 76 });

    await Promise.all([
      display.toFile(paths.displayPath),
      thumbnail.toFile(paths.thumbnailPath),
    ]);

    return {
      width: metadata.autoOrient.width,
      height: metadata.autoOrient.height,
      durationMs: null,
      takenAt: await photoTakenAt(sourcePath),
    };
  }

  private isHeic(sourcePath: string): boolean {
    return [".heic", ".heif"].includes(extname(sourcePath).toLowerCase());
  }

  private async convertHeic(
    sourcePath: string,
    workDir: string,
  ): Promise<string> {
    const convertedPath = join(workDir, "converted.png");
    await this.binaries.run("heif-convert", [sourcePath, convertedPath]);
    return convertedPath;
  }
}
