import sharp from "sharp";
import { describe, expect, it } from "vitest";

import { encodeIco } from "../../src/shared/lib/ico";

describe("ICO file", () => {
  it("lists every image with its size and place", async () => {
    const images = await Promise.all(
      [16, 48].map(async (size) => ({
        size,
        png: await sharp({
          create: { width: size, height: size, channels: 4, background: "red" },
        })
          .png()
          .toBuffer(),
      })),
    );
    const ico = encodeIco(images);
    expect([...ico.subarray(0, 6)]).toEqual([0, 0, 1, 0, 2, 0]);
    for (const [index, { size, png }] of images.entries()) {
      const entry = 6 + 16 * index;
      expect(ico.readUInt8(entry)).toBe(size);
      const start = ico.readUInt32LE(entry + 12);
      expect(ico.subarray(start, start + ico.readUInt32LE(entry + 8))).toEqual(
        png,
      );
    }
  });
});
