import { albumPath, createAlbumInputSchema } from "@pukapuk/contract/catalog";
import type { APIRoute } from "astro";

import { createAlbum } from "../features/catalog/api/albums";
import { seeOther, withParameter } from "../shared/lib/navigation";

export const POST: APIRoute = async ({ request }) => {
  const form = await request.formData();
  const input = createAlbumInputSchema.safeParse({ title: form.get("title") });
  if (!input.success) {
    return seeOther(withParameter("/albums/new", "error", "title"));
  }
  try {
    const album = await createAlbum(request, input.data);
    return seeOther(albumPath(album.id));
  } catch {
    return seeOther(withParameter("/albums/new", "error", "action"));
  }
};
