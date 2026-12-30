import { defineMiddleware } from "astro:middleware";
import { loginPath } from "@pukapuk/contract/identity";

import { currentUser } from "./features/identity/api/session";
import { requestLocale } from "./features/preferences/api/preferences";
import { currentInternalPath, seeOther } from "./shared/lib/navigation";

const openPaths = new Set(["/login", "/session", "/preferences", "/_image"]);

/** Requires a session on every page, except those needed to open one. */
export const onRequest = defineMiddleware(async (context, next) => {
  context.locals.user = null;
  context.locals.locale = requestLocale(context.request);
  if (context.isPrerendered) {
    return next();
  }
  const { pathname } = context.url;
  if (!openPaths.has(pathname)) {
    context.locals.user = await currentUser(context.request);
    if (context.locals.user === null) {
      return seeOther(
        loginPath(
          context.request.method === "GET"
            ? currentInternalPath(context.url)
            : undefined,
        ),
      );
    }
  }
  const response = await next();
  if (response.headers.get("content-type")?.includes("text/html")) {
    response.headers.set("cache-control", "private, no-store");
  }
  return response;
});
