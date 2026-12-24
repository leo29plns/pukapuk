import { stat } from "node:fs/promises";
import { join } from "node:path";

import { Injectable } from "@nestjs/common";
import sharp from "sharp";

import type {
  ProcessedMedia,
  ProcessingPaths,
} from "../domain/entities/gallery.js";
import { VideoMediaProcessor } from "../domain/ports/media-processor.js";
import { BinaryRunner } from "./binary-runner.js";
import { writeThumbnail } from "./thumbnail.js";
import { PROBE_ARGUMENTS, parseProbe, videoFilters } from "./video-probe.js";

/** Converts any video into an H.264/AAC file that every browser can stream. */
@Injectable()
export class FfmpegVideoMediaProcessor extends VideoMediaProcessor {
  constructor(private readonly binaries: BinaryRunner) {
    super();
  }

  async process(
    sourcePath: string,
    paths: ProcessingPaths,
    signal?: AbortSignal,
  ): Promise<ProcessedMedia> {
    const probe = parseProbe(
      await this.binaries.run(
        "ffprobe",
        [...PROBE_ARGUMENTS, sourcePath],
        signal,
      ),
    );
    const filters = videoFilters(probe);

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
        ["-vf", filters],
        ["-c:v", "libx264"],
        ["-preset", "fast"],
        ["-crf", "23"],
        ["-c:a", "aac"],
        ["-b:a", "128k"],
        ["-movflags", "+faststart", paths.displayPath],
      ],
      signal,
    );

    return {
      width: probe.width,
      height: probe.height,
      durationMs: probe.durationMs,
      takenAt: (probe.takenAt ?? (await stat(sourcePath)).mtime).toISOString(),
    };
  }

  private ffmpeg(
    options: readonly string[][],
    signal: AbortSignal | undefined,
  ): Promise<string> {
    return this.binaries.run(
      "ffmpeg",
      ["-v", "error", "-nostdin", "-y", ...options.flat()],
      signal,
    );
  }
}
