import { mkdir, stat } from "node:fs/promises";
import { join } from "node:path";

import { Injectable } from "@nestjs/common";
import sharp from "sharp";
import { z } from "zod";

import type {
  ProcessedMedia,
  ProcessingPaths,
} from "../domain/entities/gallery.js";
import { VideoMediaProcessor } from "../domain/ports/media-processor.js";
import { BinaryRunner } from "./binary-runner.js";
import { validDate } from "./media-metadata.js";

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

@Injectable()
export class FfmpegVideoMediaProcessor extends VideoMediaProcessor {
  constructor(private readonly binaries: BinaryRunner) {
    super();
  }

  async process(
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
}
