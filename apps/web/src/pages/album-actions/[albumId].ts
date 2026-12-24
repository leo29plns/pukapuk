import {
  albumPath,
  idSchema,
  isInternalPath,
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
  const albumId = params.albumId ?? "";
  if (!idSchema.safeParse(albumId).success) {
    return new Response("Album not found", { status: 404 });
  }
  const editPath = `/albums/${encodeURIComponent(albumId)}/edit`;
  const form = await request.formData();
  const action = form.get("action");
  const requestedReturn = form.get("returnTo");
  const returnPath =
    typeof requestedReturn === "string" && isInternalPath(requestedReturn)
      ? requestedReturn
      : albumPath(albumId);
  const failurePath = action === "rename" ? editPath : returnPath;
  const withQuery = (path: string, query: string): string =>
    `${path}${path.includes("?") ? "&" : "?"}${query}`;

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
        return redirect(withQuery(failurePath, "error=validation"));
      }
      await updateAlbum(request, albumId, input.data);
      return redirect(action === "rename" ? albumPath(albumId) : returnPath);
    }

    if (action === "delete-album") {
      const response = await deleteAlbum(request, albumId);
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
        return redirect(withQuery(failurePath, "error=selection"));
      }
      for (const id of ids) {
        const response = await deleteMedia(request, id);
        if (!response.ok) {
          throw new Error("Media deletion failed");
        }
      }
      return redirect(returnPath);
    }
  } catch {
    return redirect(withQuery(failurePath, "error=action"));
  }
  return redirect(withQuery(failurePath, "error=action"));
};
