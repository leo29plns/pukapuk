import { albumPath, createAlbumInputSchema } from "@pukapuk/shared";
import type { APIRoute } from "astro";

import { createAlbum } from "../features/catalog/api/albums";
import { internalNext } from "../shared/navigation";

const redirect = (location: string): Response =>
  new Response(null, {
    status: 303,
    headers: { location, "cache-control": "no-store" },
  });

const errorPath = (next: string): string => {
  const url = new URL(internalNext(next), "http://pukapuk.local");
  url.searchParams.set("error", "create");
  return `${url.pathname}${url.search}`;
};

export const POST: APIRoute = async ({ request }) => {
  const form = await request.formData();
  const next = internalNext(form.get("next"), "/albums/new");
  const input = createAlbumInputSchema.safeParse({ title: form.get("title") });
  if (!input.success) {
    return redirect(errorPath(next));
  }
  try {
    const album = await createAlbum(request, input.data);
    return redirect(albumPath(album.slug));
  } catch {
    return redirect(errorPath(next));
  }
};
