import {
  albumEditPath,
  albumPath,
  sortOrderSchema,
  updateAlbumInputSchema,
} from "@pukapuk/contract/catalog";
import { idSchema } from "@pukapuk/contract/common";
import type { APIRoute } from "astro";

import {
  deleteAlbum,
  deleteMedia,
  getAlbum,
  retryMedia,
  updateAlbum,
} from "../../features/catalog/api/albums";
import {
  type AlbumAction,
  albumActions,
  selectedMediaIds,
} from "../../features/catalog/lib/album-forms";
import {
  internalNext,
  seeOther,
  withParameter,
} from "../../shared/lib/navigation";

interface ActionContext {
  request: Request;
  albumId: string;
  form: FormData;
  mediaIds: string[];
  /** Page the form was sent from. */
  origin: string;
}

/** Each action returns the page to show next. */
const actions: Record<
  AlbumAction,
  (context: ActionContext) => Promise<string>
> = {
  async describe({ request, albumId, form }) {
    const input = updateAlbumInputSchema.safeParse({
      title: form.get("title"),
      note: form.get("note") ?? undefined,
    });
    if (!input.success) {
      const [issue] = input.error.issues;
      const error = issue?.path[0] === "note" ? "note" : "title";
      return withParameter(albumEditPath(albumId), "error", error);
    }
    await updateAlbum(request, albumId, input.data);
    return albumPath(albumId);
  },
  async sort({ request, albumId, form, origin }) {
    const sortOrder = sortOrderSchema.parse(form.get("sortOrder"));
    await updateAlbum(request, albumId, { sortOrder });
    return origin;
  },
  async "delete-album"({ request, albumId }) {
    await deleteAlbum(request, albumId);
    return "/";
  },
  async cover({ request, albumId, mediaIds, origin }) {
    const [coverMediaId] = mediaIds;
    if (coverMediaId === undefined) {
      return withParameter(origin, "error", "selection");
    }
    await updateAlbum(request, albumId, { coverMediaId });
    return origin;
  },
  async "delete-media"({ request, mediaIds, origin }) {
    if (mediaIds.length === 0) {
      return withParameter(origin, "error", "selection");
    }
    for (const id of mediaIds) {
      await deleteMedia(request, id);
    }
    return origin;
  },
  async "retry-media"({ request, mediaIds, origin }) {
    for (const id of mediaIds) {
      await retryMedia(request, id);
    }
    return origin;
  },
  /** Asks what is still in progress: the page may be older than that. */
  async "cancel-processing"({ request, albumId, origin }) {
    const { media } = await getAlbum(request, albumId);
    for (const { id, status } of media) {
      if (status === "processing") {
        await deleteMedia(request, id);
      }
    }
    return origin;
  },
};

export const POST: APIRoute = async ({ request, params }) => {
  const albumId = params.albumId ?? "";
  if (!idSchema.safeParse(albumId).success) {
    return new Response(null, { status: 404 });
  }
  const form = await request.formData();
  const origin = internalNext(form.get("returnTo"), albumPath(albumId));
  const action = albumActions.find((name) => name === form.get("action"));
  if (action === undefined) {
    return seeOther(withParameter(origin, "error", "action"));
  }
  try {
    return seeOther(
      await actions[action]({
        request,
        albumId,
        form,
        mediaIds: selectedMediaIds(form),
        origin,
      }),
    );
  } catch {
    return seeOther(withParameter(origin, "error", "action"));
  }
};
