import type { APIRoute } from "astro";
import sharp from "sharp";

import favicon from "../../public/favicon.svg?raw";
import { encodeIco } from "../shared/lib/ico";

/** Written once, during the build, next to the other static files. */
export const prerender = true;

const SIZES = [16, 32, 48];

export const GET: APIRoute = async () => {
  const images = await Promise.all(
    SIZES.map(async (size) => ({
      size,
      png: await sharp(Buffer.from(favicon)).resize(size).png().toBuffer(),
    })),
  );
  return new Response(new Uint8Array(encodeIco(images)), {
    headers: { "content-type": "image/x-icon" },
  });
};
