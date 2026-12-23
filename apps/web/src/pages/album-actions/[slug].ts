import {
  albumPath,
  idSchema,
  slugSchema,
  updateAlbumInputSchema,
} from "@pukapuk/shared";
import type { APIRoute } from "astro";

import {
  deleteAlbum,
  deleteMedia,
  updateAlbum,
} from "../../features/catalog/api/albums";

const redirect = (location: string): Response =>
  new Response(null, {
    status: 303,
    headers: { location, "cache-control": "no-store" },
  });

export const POST: APIRoute = async ({ request, params }) => {
  const slug = params.slug ?? "";
  if (!slugSchema.safeParse(slug).success) {
    return new Response("Album not found", { status: 404 });
  }
  const editPath = `/albums/${encodeURIComponent(slug)}/edit`;
  const form = await request.formData();
  const action = form.get("action");

  try {
    if (action === "rename" || action === "cover") {
      const input = updateAlbumInputSchema.safeParse(
        action === "rename"
          ? { title: form.get("title") }
          : {
              coverMediaId:
                typeof form.get("coverMediaId") === "string" &&
                form.get("coverMediaId") !== ""
                  ? form.get("coverMediaId")
                  : null,
            },
      );
      if (!input.success) {
        return redirect(`${editPath}?error=validation`);
      }
      await updateAlbum(request, slug, input.data);
      return redirect(
        action === "rename" ? albumPath(slug) : `${editPath}?updated=cover`,
      );
    }

    if (action === "delete-album") {
      const response = await deleteAlbum(request, slug);
      if (!response.ok) {
        throw new Error("Album deletion failed");
      }
      return redirect("/?deleted=album");
    }

    if (action === "delete-media") {
      const ids = form
        .getAll("mediaId")
        .filter((value): value is string => typeof value === "string")
        .filter((value) => idSchema.safeParse(value).success);
      if (ids.length === 0) {
        return redirect(`${editPath}?error=selection`);
      }
      for (const id of ids) {
        const response = await deleteMedia(request, id);
        if (!response.ok) {
          throw new Error("Media deletion failed");
        }
      }
      return redirect(`${editPath}?updated=media`);
    }
  } catch {
    return redirect(`${editPath}?error=action`);
  }
  return redirect(`${editPath}?error=action`);
};
