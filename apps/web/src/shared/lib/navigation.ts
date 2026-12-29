import { isInternalPath } from "@pukapuk/contract/common";

export function internalNext(
  value: FormDataEntryValue | string | null | undefined,
  fallback = "/",
): string {
  return typeof value === "string" && isInternalPath(value) ? value : fallback;
}

export function currentInternalPath(url: URL): string {
  return internalNext(`${url.pathname}${url.search}`);
}

/** Adds a query parameter to an internal path. */
export function withParameter(
  path: string,
  name: string,
  value: string,
): string {
  const url = new URL(internalNext(path), "http://internal");
  url.searchParams.set(name, value);
  return `${url.pathname}${url.search}`;
}

export function loginErrorPath(next: string, error: string): string {
  const parameters = new URLSearchParams({ error, next: internalNext(next) });
  return `/login?${parameters.toString()}`;
}

/** Answers a form post with a page to load through GET. */
export function seeOther(
  location: string,
  headers: Record<string, string> = {},
): Response {
  return new Response(null, {
    status: 303,
    headers: { location, "cache-control": "no-store", ...headers },
  });
}
