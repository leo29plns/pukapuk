import { mkdir, readFile, stat } from "node:fs/promises";
import { extname, join } from "node:path";

import { Injectable } from "@nestjs/common";
import exifr from "exifr";
import sharp from "sharp";
import { z } from "zod";

import { BinaryRunner } from "./binary-runner.js";

export interface ProcessingPaths {
  displayPath: string;
  thumbnailPath: string;
  workDir: string;
}

export interface ProcessedMedia {
  width: number;
  height: number;
  durationMs: number | null;
  takenAt: string;
}

const probeSchema = z.object({
  streams: z.array(
    z.object({
      codec_type: z.string().optional(),
      width: z.number().int().positive().optional(),
      height: z.number().int().positive().optional(),
      tags: z.object({ creation_time: z.string().optional() }).optional(),
    }),
  ),
  format: z.object({
    duration: z.string().optional(),
    tags: z.object({ creation_time: z.string().optional() }).optional(),
  }),
});

const validDate = (value: unknown): Date | null => {
  if (!(value instanceof Date) && typeof value !== "string") {
    return null;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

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
export class MediaProcessor {
  constructor(private readonly binaries: BinaryRunner) {}

  async processPhoto(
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
      takenAt: await this.photoTakenAt(sourcePath),
    };
  }

  async processVideo(
    sourcePath: string,
    paths: ProcessingPaths,
  ): Promise<ProcessedMedia> {
    await mkdir(paths.workDir, { recursive: true });
    const probe = probeSchema.parse(
      JSON.parse(
        await this.binaries.run("ffprobe", [
          "-v",
          "error",
          "-show_entries",
          "format=duration:stream=codec_type,width,height:format_tags=creation_time:stream_tags=creation_time",
          "-of",
          "json",
          sourcePath,
        ]),
      ),
    );
    const video = probe.streams.find((stream) => stream.codec_type === "video");
    if (
      video?.width === undefined ||
      video.height === undefined ||
      probe.format.duration === undefined
    ) {
      throw new Error("The video has no valid dimensions or duration");
    }

    const durationMs = Math.max(
      0,
      Math.round(Number(probe.format.duration) * 1000),
    );
    if (!Number.isFinite(durationMs)) {
      throw new Error("The video has an invalid duration");
    }

    const framePath = join(paths.workDir, "frame.png");
    await this.binaries.run("ffmpeg", [
      "-v",
      "error",
      "-y",
      "-ss",
      String(durationMs / 2000),
      "-i",
      sourcePath,
      "-map",
      "0:v:0",
      "-frames:v",
      "1",
      "-update",
      "1",
      framePath,
    ]);
    await sharp(framePath)
      .resize({
        width: 512,
        height: 512,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 76 })
      .toFile(paths.thumbnailPath);
    await this.binaries.run("ffmpeg", [
      "-v",
      "error",
      "-y",
      "-i",
      sourcePath,
      "-map",
      "0:v:0",
      "-map",
      "0:a:0?",
      "-c:v",
      "libx264",
      "-preset",
      "medium",
      "-crf",
      "23",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "aac",
      "-b:a",
      "128k",
      "-movflags",
      "+faststart",
      paths.displayPath,
    ]);

    const creationDate =
      validDate(probe.format.tags?.creation_time) ??
      validDate(video.tags?.creation_time);
    return {
      width: video.width,
      height: video.height,
      durationMs,
      takenAt: (creationDate ?? (await stat(sourcePath)).mtime).toISOString(),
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

  private async photoTakenAt(sourcePath: string): Promise<string> {
    let excerpt: unknown;
    try {
      excerpt = await exifr.parse(await readFile(sourcePath), [
        "DateTimeOriginal",
        "CreateDate",
      ]);
    } catch {
      excerpt = undefined;
    }
    const parsed = z
      .object({
        DateTimeOriginal: z.unknown().optional(),
        CreateDate: z.unknown().optional(),
      })
      .passthrough()
      .safeParse(excerpt ?? {});
    const tags = parsed.success ? parsed.data : {};
    const takenAt =
      validDate(tags.DateTimeOriginal) ??
      validDate(tags.CreateDate) ??
      (await stat(sourcePath)).mtime;
    return takenAt.toISOString();
  }
}
