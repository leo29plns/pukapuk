import type { DetectedMedia } from "../domain/ports/original-storage.js";

const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);
const HEVC_IMAGE_BRANDS = new Set([
  "heic",
  "heix",
  "hevc",
  "hevx",
  "heim",
  "heis",
  "hevm",
  "hevs",
]);
/** Still image brands whose codec heif-convert may not know. */
const OTHER_IMAGE_BRANDS = new Set(["avif", "avis", "mif1", "msf1"]);
/** First boxes of QuickTime files written before `ftyp` existed. */
const LEGACY_QUICKTIME_BOXES = new Set(["moov", "mdat", "wide"]);

/** Bytes to read so that the whole list of brands of a real file fits. */
export const SIGNATURE_LENGTH = 256;

/** Identifies a photo or a video from its first bytes. */
export function detectMedia(header: Buffer): DetectedMedia | null {
  const text = (start: number, end: number): string =>
    header.toString("latin1", start, end);

  if (header.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) {
    return { kind: "photo", extension: ".jpg" };
  }
  if (header.subarray(0, 8).equals(PNG_SIGNATURE)) {
    return { kind: "photo", extension: ".png" };
  }
  if (text(0, 4) === "RIFF" && text(8, 12) === "WEBP") {
    return { kind: "photo", extension: ".webp" };
  }
  const box = text(4, 8);
  if (LEGACY_QUICKTIME_BOXES.has(box)) {
    return { kind: "video", extension: ".mov" };
  }
  if (box !== "ftyp" || header.length < 12) {
    return null;
  }

  // Layout: size, "ftyp", major brand, version, then the compatible brands.
  const end = Math.min(header.readUInt32BE(0), header.length);
  const major = text(8, 12);
  const brands = [major];
  for (let offset = 16; offset + 4 <= end; offset += 4) {
    brands.push(text(offset, offset + 4));
  }
  if (brands.some((brand) => HEVC_IMAGE_BRANDS.has(brand))) {
    return { kind: "photo", extension: ".heic" };
  }
  if (brands.some((brand) => OTHER_IMAGE_BRANDS.has(brand))) {
    return null;
  }
  return { kind: "video", extension: major === "qt  " ? ".mov" : ".mp4" };
}
