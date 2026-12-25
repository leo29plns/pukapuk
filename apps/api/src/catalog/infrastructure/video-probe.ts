import type { MediaMetadata } from "@pukapuk/shared";
import { z } from "zod";

import { cameraName, validDate, validLocation } from "./media-metadata.js";

const tagsSchema = z.record(z.string(), z.string()).default({});

const probeSchema = z.object({
  streams: z.array(
    z.object({
      codec_type: z.string().optional(),
      width: z.number().int().positive().optional(),
      height: z.number().int().positive().optional(),
      color_transfer: z.string().optional(),
      side_data_list: z
        .array(z.object({ rotation: z.number().optional() }))
        .default([]),
      tags: tagsSchema,
    }),
  ),
  format: z.object({ duration: z.string().optional(), tags: tagsSchema }),
});

const HDR_TRANSFERS = new Set(["arib-std-b67", "smpte2084"]);
const MAX_LONG_SIDE = 1920;

export interface VideoProbe {
  /** Dimensions as displayed, once the rotation of the phone is applied. */
  width: number;
  height: number;
  durationMs: number;
  isHdr: boolean;
  takenAt: Date | null;
  camera: string | null;
  location: MediaMetadata["location"];
}

/** Latitude and longitude at the start of an ISO 6709 text. */
const ISO_6709 = /^([+-]\d+(?:\.\d+)?)([+-]\d+(?:\.\d+)?)/;

function parseLocation(text = ""): MediaMetadata["location"] {
  const [, latitude, longitude] = ISO_6709.exec(text) ?? [];
  return validLocation(Number(latitude), Number(longitude));
}

export const PROBE_ARGUMENTS = [
  "-v",
  "error",
  "-show_entries",
  "format=duration:format_tags:stream=codec_type,width,height,color_transfer:stream_tags:stream_side_data=rotation",
  "-of",
  "json",
];

/** Reads the output of ffprobe. */
export function parseProbe(output: string): VideoProbe {
  const { streams, format } = probeSchema.parse(JSON.parse(output));
  const video = streams.find((stream) => stream.codec_type === "video");
  const durationMs = Math.round(Number(format.duration) * 1000);
  if (
    video?.width === undefined ||
    video.height === undefined ||
    !(durationMs >= 0)
  ) {
    throw new Error("The video has no valid dimensions or duration");
  }
  const rotation =
    video.side_data_list.find((item) => item.rotation !== undefined)
      ?.rotation ?? 0;
  const isSideways = Math.abs(rotation) % 180 === 90;
  return {
    width: isSideways ? video.height : video.width,
    height: isSideways ? video.width : video.height,
    durationMs,
    isHdr: HDR_TRANSFERS.has(video.color_transfer ?? ""),
    takenAt:
      // iPhones write the export date in creation_time and keep this one.
      validDate(format.tags["com.apple.quicktime.creationdate"]) ??
      validDate(format.tags.creation_time) ??
      validDate(video.tags.creation_time),
    camera: cameraName(
      format.tags["com.apple.quicktime.make"] ??
        format.tags["com.android.manufacturer"],
      format.tags["com.apple.quicktime.model"] ??
        format.tags["com.android.model"],
    ),
    location: parseLocation(
      format.tags["com.apple.quicktime.location.ISO6709"] ??
        format.tags.location,
    ),
  };
}

/** Filters producing a standard dynamic range picture of at most 1080p. */
export function videoFilters({
  width,
  height,
  isHdr,
}: Pick<VideoProbe, "width" | "height" | "isHdr">): string {
  const scale = Math.min(1, MAX_LONG_SIDE / Math.max(width, height));
  // H.264 with 4:2:0 chroma needs even dimensions.
  const even = (side: number): number =>
    Math.max(2, Math.round((side * scale) / 2) * 2);
  return [
    `scale=${even(width)}:${even(height)}`,
    ...(isHdr
      ? [
          "zscale=t=linear:npl=100",
          "format=gbrpf32le",
          "zscale=p=bt709",
          "tonemap=hable:desat=0",
          "zscale=t=bt709:m=bt709:r=tv",
        ]
      : []),
    "format=yuv420p",
  ].join(",");
}
