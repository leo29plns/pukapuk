import { updateMediaInputSchema } from "@pukapuk/contract/catalog";
import { idSchema } from "@pukapuk/contract/common";
import type { APIRoute } from "astro";

import { captionMedia } from "../../features/catalog/api/albums";
import {
  internalNext,
  seeOther,
  withParameter,
} from "../../shared/lib/navigation";

/** Receives the native form of a caption. */
export const POST: APIRoute = async ({ request, params }) => {
  const mediaId = params.mediaId ?? "";
  if (!idSchema.safeParse(mediaId).success) {
    return new Response(null, { status: 404 });
  }
  const form = await request.formData();
  const origin = internalNext(form.get("returnTo"), "/");
  const input = updateMediaInputSchema.safeParse({
    caption: form.get("caption"),
  });
  if (!input.success) {
    return seeOther(withParameter(origin, "error", "note"));
  }
  try {
    await captionMedia(request, mediaId, input.data);
    return seeOther(origin);
  } catch {
    return seeOther(withParameter(origin, "error", "action"));
  }
};
