import { stat } from "node:fs/promises";
import { join } from "node:path";

import { Inject, Injectable } from "@nestjs/common";
import type { ConfigType } from "@nestjs/config";
import type { MediaMetadata } from "@pukapuk/contract/catalog";
import sharp from "sharp";

import { mediaConfig } from "../../../config/media.config.js";
import type {
  ProcessedMedia,
  ProcessingPaths,
} from "../../domain/entities/gallery.js";
import { VideoMediaProcessor } from "../../domain/ports/media-processor.js";
import { BinaryRunner } from "./binary-runner.js";
import { writeThumbnail } from "./thumbnail.js";
import {
  PROBE_ARGUMENTS,
  parseProbe,
  type VideoProbe,
  videoFilters,
} from "./video-probe.js";

const metadataOf = (
  { camera, location }: VideoProbe,
  fileSize: number,
): MediaMetadata => ({
  fileSize,
  camera,
  location,
  lens: null,
  exposureTime: null,
  aperture: null,
  iso: null,
  focalLength: null,
});

/**
 * Turns any video into an H.264/AAC file that every browser can stream. What is
 * already in these formats is copied, which costs almost nothing.
 */
@Injectable()
export class FfmpegVideoMediaProcessor extends VideoMediaProcessor {
  constructor(
    private readonly binaries: BinaryRunner,
    @Inject(mediaConfig.KEY)
    private readonly config: ConfigType<typeof mediaConfig>,
  ) {
    super();
  }

  async process(
    sourcePath: string,
    paths: ProcessingPaths,
    signal?: AbortSignal,
  ): Promise<ProcessedMedia> {
    const probe = await this.probe(sourcePath, signal);
    const filters = videoFilters(probe);
    const threads = String(this.config.conversionThreads);

    const framePath = join(paths.workDir, "frame.png");
    await this.ffmpeg(
      [
        ["-ss", String(probe.durationMs / 2000)],
        ["-i", sourcePath],
        ["-map", "0:v:0"],
        ["-vf", filters],
        ["-frames:v", "1"],
        ["-update", "1", framePath],
      ],
      signal,
    );
    await writeThumbnail(sharp(framePath), paths.thumbnailPath);

    await this.ffmpeg(
      [
        ["-i", sourcePath],
        ["-map", "0:v:0"],
        ["-map", "0:a:0?"],
        // Original metadata may include the GPS position of the phone.
        ["-map_metadata", "-1"],
        ...(probe.isPlayable
          ? [["-c:v", "copy"]]
          : [
              ["-vf", filters],
              ["-c:v", "libx264"],
              ["-preset", "fast"],
              ["-crf", "23"],
            ]),
        ...(probe.hasPlayableSound
          ? [["-c:a", "copy"]]
          : [
              ["-c:a", "aac"],
              ["-b:a", "128k"],
            ]),
        // The first one only limits the decoder.
        ["-threads", threads],
        ["-movflags", "+faststart", paths.displayPath],
      ],
      signal,
    );

    const file = await stat(sourcePath);
    return {
      width: probe.width,
      height: probe.height,
      durationMs: probe.durationMs,
      takenAt: (probe.takenAt ?? file.mtime).toISOString(),
      metadata: metadataOf(probe, file.size),
    };
  }

  async readMetadata(
    sourcePath: string,
    signal?: AbortSignal,
  ): Promise<MediaMetadata> {
    const probe = await this.probe(sourcePath, signal);
    return metadataOf(probe, (await stat(sourcePath)).size);
  }

  private async probe(
    sourcePath: string,
    signal: AbortSignal | undefined,
  ): Promise<VideoProbe> {
    return parseProbe(
      await this.binaries.run(
        "ffprobe",
        [...PROBE_ARGUMENTS, sourcePath],
        signal,
      ),
    );
  }

  private ffmpeg(
    options: readonly string[][],
    signal: AbortSignal | undefined,
  ): Promise<string> {
    const threads = String(this.config.conversionThreads);
    return this.binaries.run(
      "ffmpeg",
      [
        ...["-v", "error", "-nostdin", "-y"],
        ...["-filter_threads", threads, "-threads", threads],
        ...options.flat(),
      ],
      signal,
    );
  }
}
