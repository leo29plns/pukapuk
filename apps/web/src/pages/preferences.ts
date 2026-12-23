import { preferencesSchema } from "@pukapuk/shared";
import type { APIRoute } from "astro";

import { preferencesSetCookie } from "../features/preferences/api/preferences.js";
import { internalNext } from "../shared/navigation.js";

export const POST: APIRoute = async ({ request }) => {
  const form = await request.formData();
  const next = internalNext(form.get("next"));
  const parsed = preferencesSchema.safeParse({
    theme: form.get("theme"),
    mode: form.get("mode"),
  });
  const json = request.headers.get("accept") === "application/json";
  if (!parsed.success) {
    if (json) {
      return Response.json(
        { error: "Invalid preferences" },
        { status: 400, headers: { "cache-control": "no-store" } },
      );
    }
    return new Response(null, {
      status: 303,
      headers: { location: next, "cache-control": "no-store" },
    });
  }

  const secure =
    new URL(request.url).protocol === "https:" ||
    request.headers.get("x-forwarded-proto") === "https";
  const headers = new Headers({
    "cache-control": "private, no-store",
    "set-cookie": preferencesSetCookie(parsed.data, secure),
  });
  if (json) {
    return new Response(null, { status: 204, headers });
  }
  headers.set("location", next);
  return new Response(null, { status: 303, headers });
};
