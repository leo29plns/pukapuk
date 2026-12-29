import { loginInputSchema } from "@pukapuk/contract/identity";
import type { APIRoute } from "astro";

import {
  login,
  logout,
  withSessionCookie,
} from "../features/identity/api/session";
import {
  internalNext,
  loginErrorPath,
  seeOther,
} from "../shared/lib/navigation";

export const POST: APIRoute = async ({ request }) => {
  const form = await request.formData();
  const action = form.get("action");
  if (action === "logout") {
    let response: Response;
    try {
      response = await logout(request);
    } catch {
      return seeOther("/login?error=logout");
    }
    if (!response.ok) {
      return seeOther("/login?error=logout");
    }
    return seeOther(
      internalNext(form.get("next"), "/login"),
      withSessionCookie(response),
    );
  }
  if (action !== "login") {
    return seeOther("/login?error=unavailable");
  }

  const next = internalNext(form.get("next"));
  const input = loginInputSchema.safeParse({
    username: form.get("username"),
    password: form.get("password"),
  });
  if (!input.success) {
    return seeOther(loginErrorPath(next, "credentials"));
  }

  let response: Response;
  try {
    response = await login(request, input.data);
  } catch {
    return seeOther(loginErrorPath(next, "unavailable"));
  }
  if (!response.ok) {
    const error =
      response.status === 429
        ? "throttle"
        : response.status === 401
          ? "credentials"
          : "unavailable";
    return seeOther(loginErrorPath(next, error));
  }
  return seeOther(next, withSessionCookie(response));
};
