import { describe, expect, it } from "vitest";

import {
  parseProbe,
  videoFilters,
} from "../../src/catalog/infrastructure/processing/video-probe.js";

const probe = (video: object, tags: object = {}): string =>
  JSON.stringify({
    streams: [{ codec_type: "audio" }, { codec_type: "video", ...video }],
    format: { duration: "2.5", tags },
  });

describe("video probe", () => {
  it("reports the dimensions as displayed for a portrait recording", () => {
    expect(
      parseProbe(
        probe({
          width: 3840,
          height: 2160,
          side_data_list: [{ rotation: -90 }],
        }),
      ),
    ).toMatchObject({ width: 2160, height: 3840, durationMs: 2500 });
  });

  it("prefers the capture date of the iPhone to the export date", () => {
    const { takenAt } = parseProbe(
      probe(
        { width: 2, height: 2 },
        {
          creation_time: "2026-09-01T00:00:00Z",
          "com.apple.quicktime.creationdate": "2026-07-14T23:30:00+0200",
        },
      ),
    );
    expect(takenAt?.toISOString()).toBe("2026-07-14T21:30:00.000Z");
  });

  it("reads the camera and the place written by a phone", () => {
    expect(
      parseProbe(
        probe(
          { width: 2, height: 2 },
          {
            "com.apple.quicktime.make": "Apple",
            "com.apple.quicktime.model": "iPhone 12 mini",
            "com.apple.quicktime.location.ISO6709": "+48.8583-002.2945+035.1/",
          },
        ),
      ),
    ).toMatchObject({
      camera: "Apple iPhone 12 mini",
      location: { latitude: 48.8583, longitude: -2.2945 },
    });
    expect(parseProbe(probe({ width: 2, height: 2 }))).toMatchObject({
      camera: null,
      location: null,
    });
  });

  it("rejects a file without video", () => {
    expect(() => parseProbe(probe({}))).toThrow("no valid dimensions");
  });

  it("limits the size, keeps even sides and never enlarges", () => {
    const filters = (width: number, height: number) =>
      videoFilters({
        width,
        height,
        isHdr: false,
      });
    expect(filters(2160, 3840)).toBe("scale=1080:1920,format=yuv420p");
    expect(filters(641, 361)).toBe("scale=642:362,format=yuv420p");
  });

  it("only copies what every browser can play", () => {
    const playable = {
      codec_name: "h264",
      pix_fmt: "yuv420p",
      width: 1920,
      height: 1080,
    };
    const isPlayable = (video: object, bitRate = "9000000") =>
      parseProbe(
        JSON.stringify({
          streams: [{ codec_type: "video", ...playable, ...video }],
          format: { duration: "2", bit_rate: bitRate },
        }),
      ).isPlayable;
    expect(isPlayable({})).toBe(true);
    expect(isPlayable({ codec_name: "hevc" })).toBe(false);
    expect(isPlayable({ pix_fmt: "yuv420p10le" })).toBe(false);
    expect(isPlayable({ width: 3840, height: 2160 })).toBe(false);
    expect(isPlayable({ color_transfer: "smpte2084" })).toBe(false);
    expect(isPlayable({}, "50000000")).toBe(false);
  });

  it("converts high dynamic range to standard colors", () => {
    const parsed = parseProbe(
      probe({ width: 1920, height: 1080, color_transfer: "arib-std-b67" }),
    );
    expect(videoFilters(parsed)).toContain("tonemap");
  });
});
