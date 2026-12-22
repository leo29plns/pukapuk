import { isInternalPath } from "@pukapuk/shared";

export function internalNext(
  value: FormDataEntryValue | string | null | undefined,
  fallback = "/",
): string {
  return typeof value === "string" && isInternalPath(value) ? value : fallback;
}

export function currentInternalPath(url: URL): string {
  return internalNext(`${url.pathname}${url.search}`);
}

export function loginErrorPath(next: string, error: string): string {
  const parameters = new URLSearchParams({ error, next: internalNext(next) });
  return `/login?${parameters.toString()}`;
}
