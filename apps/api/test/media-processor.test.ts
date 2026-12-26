import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { BinaryRunner } from "../src/catalog/infrastructure/binary-runner.js";
import { FfmpegVideoMediaProcessor } from "../src/catalog/infrastructure/ffmpeg-video.media-processor.js";
import { SharpPhotoMediaProcessor } from "../src/catalog/infrastructure/sharp-photo.media-processor.js";

interface BinaryCall {
  file: string;
  args: string[];
}

class FakeBinaryRunner extends BinaryRunner {
  readonly calls: BinaryCall[] = [];

  override async run(file: string, args: string[]): Promise<string> {
    this.calls.push({ file, args });
    if (file === "ffprobe") {
      return JSON.stringify({
        streams: [
          {
            codec_type: "video",
            width: 1920,
            height: 1080,
            tags: { creation_time: "2024-02-03T04:05:06.000Z" },
          },
        ],
        format: {
          duration: "4.25",
          tags: { creation_time: "2024-02-03T04:05:06.000Z" },
        },
      });
    }
    const output = args.at(-1);
    if (output === undefined) {
      throw new Error("Missing output path");
    }
    if (output.endsWith(".png")) {
      await sharp({
        create: {
          width: 1920,
          height: 1080,
          channels: 3,
          background: "navy",
        },
      })
        .png()
        .toFile(output);
    } else {
      await writeFile(output, "transcoded video");
    }
    return "";
  }
}

describe("video media processor", () => {
  it("probes metadata and requests H264/AAC faststart transcoding", async () => {
    const directory = await mkdtemp(join(tmpdir(), "pukapuk-video-"));
    try {
      const workDir = join(directory, "work");
      await mkdir(workDir);
      const binaries = new FakeBinaryRunner();
      const processor = new FfmpegVideoMediaProcessor(binaries);
      const source = join(directory, "source.mov");
      await writeFile(source, "original");
      const result = await processor.process(source, {
        displayPath: join(directory, "display.mp4"),
        thumbnailPath: join(directory, "thumbnail.webp"),
        workDir,
      });

      expect(result).toEqual({
        width: 1920,
        height: 1080,
        durationMs: 4250,
        takenAt: "2024-02-03T04:05:06.000Z",
        metadata: {
          fileSize: 8,
          camera: null,
          lens: null,
          exposureTime: null,
          aperture: null,
          iso: null,
          focalLength: null,
          location: null,
        },
      });
      expect(binaries.calls.map((call) => call.file)).toEqual([
        "ffprobe",
        "ffmpeg",
        "ffmpeg",
      ]);
      const frameCall = binaries.calls[1];
      const displayCall = binaries.calls[2];
      expect(frameCall?.args).toContain("2.125");
      expect(displayCall?.args).toEqual(
        expect.arrayContaining([
          "libx264",
          "aac",
          "+faststart",
          "scale=1920:1080,format=yuv420p",
          "-map_metadata",
          "0:a:0?",
        ]),
      );
      const thumbnail = await sharp(
        join(directory, "thumbnail.webp"),
      ).metadata();
      expect(thumbnail).toMatchObject({
        format: "webp",
        width: 768,
        height: 432,
      });
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });
});

describe("photo media processor", () => {
  it.each(["converted.png", "converted-1.png"])(
    "reads %s, whatever the number of images in the HEIC file",
    async (converted) => {
      const directory = await mkdtemp(join(tmpdir(), "pukapuk-photo-"));
      try {
        const source = join(directory, "photo.heic");
        const image = sharp({
          create: { width: 8, height: 6, channels: 3, background: "navy" },
        });
        await image.clone().png().toFile(source);
        const workDir = join(directory, "work");
        await mkdir(workDir);
        class FakeHeifConvert extends BinaryRunner {
          override async run(): Promise<string> {
            await image.clone().png().toFile(join(workDir, converted));
            return "";
          }
        }

        const media = await new SharpPhotoMediaProcessor(
          new FakeHeifConvert(),
        ).process(source, {
          workDir,
          displayPath: join(directory, "display.webp"),
          thumbnailPath: join(directory, "thumbnail.webp"),
        });

        expect(media).toMatchObject({ width: 8, height: 6 });
      } finally {
        await rm(directory, { recursive: true, force: true });
      }
    },
  );
});
