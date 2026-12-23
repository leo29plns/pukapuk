import { loginInputSchema } from "@pukapuk/shared";
import type { APIRoute } from "astro";

import { login, logout } from "../features/identity/api/session";
import { internalNext, loginErrorPath } from "../shared/navigation";

const redirect = (location: string, cookie?: string): Response => {
  const headers = new Headers({ location, "cache-control": "no-store" });
  if (cookie !== undefined) {
    headers.set("set-cookie", cookie);
  }
  return new Response(null, { status: 303, headers });
};

export const POST: APIRoute = async ({ request }) => {
  const form = await request.formData();
  const action = form.get("action");
  if (action === "logout") {
    let response: Response;
    try {
      response = await logout(request);
    } catch {
      return redirect("/login?error=logout");
    }
    if (!response.ok) {
      return redirect("/login?error=logout");
    }
    return redirect(
      internalNext(form.get("next"), "/login"),
      response.headers.get("set-cookie") ?? undefined,
    );
  }
  if (action !== "login") {
    return redirect("/login?error=request");
  }

  const next = internalNext(form.get("next"));
  const input = loginInputSchema.safeParse({
    username: form.get("username"),
    password: form.get("password"),
  });
  if (!input.success) {
    return redirect(loginErrorPath(next, "credentials"));
  }

  let response: Response;
  try {
    response = await login(request, input.data);
  } catch {
    return redirect(loginErrorPath(next, "unavailable"));
  }
  if (!response.ok) {
    const error =
      response.status === 429
        ? "throttle"
        : response.status === 401
          ? "credentials"
          : "unavailable";
    return redirect(loginErrorPath(next, error));
  }
  return redirect(next, response.headers.get("set-cookie") ?? undefined);
};
