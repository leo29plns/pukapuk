import type { Sharp } from "sharp";

/** Writes the picture used by grids and covers. */
export async function writeThumbnail(
  image: Sharp,
  path: string,
): Promise<void> {
  await image
    .resize({
      width: 768,
      height: 768,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 76 })
    .toFile(path);
}
