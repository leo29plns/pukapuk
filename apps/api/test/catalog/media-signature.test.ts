import { describe, expect, it } from "vitest";

import { detectMedia } from "../../src/catalog/infrastructure/processing/media-signature.js";

const isoMedia = (major: string, ...compatible: string[]): Buffer => {
  const brands = Buffer.from(`${major}\0\0\0\0${compatible.join("")}`);
  const size = Buffer.alloc(4);
  size.writeUInt32BE(brands.length + 8);
  return Buffer.concat([size, Buffer.from("ftyp"), brands, Buffer.alloc(64)]);
};

describe("media signature", () => {
  it.each([
    ["iPhone photo", isoMedia("mif1", "mif1", "miaf", "MiHB", "heic"), ".heic"],
    ["iPhone video", isoMedia("qt  ", "qt  "), ".mov"],
    ["Android video", isoMedia("3gp4", "isom", "3gp4"), ".mp4"],
    ["old QuickTime", Buffer.from("\0\0\0\x08wide\0\0\0\0mdat"), ".mov"],
    ["JPEG", Buffer.from([0xff, 0xd8, 0xff, 0xe0]), ".jpg"],
    ["WebP", Buffer.from("RIFF\0\0\0\0WEBPVP8 "), ".webp"],
  ])("recognizes an %s", (_name, header, extension) => {
    expect(detectMedia(header)?.extension).toBe(extension);
  });

  it("rejects everything else", () => {
    expect(detectMedia(Buffer.alloc(0))).toBeNull();
    expect(detectMedia(Buffer.from("<svg onload=alert(1)>"))).toBeNull();
    expect(detectMedia(isoMedia("avif", "avif", "mif1"))).toBeNull();
  });
});
