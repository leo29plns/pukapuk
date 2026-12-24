import { extname } from "node:path";

import type { MediaKind } from "./entities/gallery.js";

const PHOTO_EXTENSIONS = new Set([
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
  ".heic",
  ".heif",
]);
const VIDEO_EXTENSIONS = new Set([".mp4", ".mov", ".hevc"]);

export function mediaKind(filename: string): MediaKind | null {
  const extension = extname(filename).toLowerCase();
  if (PHOTO_EXTENSIONS.has(extension)) {
    return "photo";
  }
  if (VIDEO_EXTENSIONS.has(extension)) {
    return "video";
  }
  return null;
}
