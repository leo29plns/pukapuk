import type { ZodType } from "zod";

export class ApiRequestError extends Error {
  constructor(
    readonly status: number,
    readonly path: string,
  ) {
    super(`API request failed with status ${status}: ${path}`);
    this.name = "ApiRequestError";
  }
}

export function apiRequest(
  request: Request | undefined,
  path: string,
  init: RequestInit = {},
  serverOrigin?: string,
): Promise<Response> {
  const browser = request === undefined;
  const origin = browser ? globalThis.location?.origin : serverOrigin;
  if (origin === undefined) {
    throw new Error("API origin is unavailable");
  }
  const headers = new Headers(init.headers);
  headers.set("accept", "application/json");
  if (request !== undefined) {
    const cookie = request.headers.get("cookie");
    if (cookie !== null) {
      headers.set("cookie", cookie);
    }
  }
  return fetch(new URL(path, origin), {
    cache: "no-store",
    ...init,
    headers,
    redirect: "manual",
    ...(browser ? { credentials: "same-origin" as const } : {}),
  });
}

export async function apiData<T>(
  request: Request | undefined,
  path: string,
  schema: ZodType<T>,
  init: RequestInit = {},
  serverOrigin?: string,
): Promise<T> {
  const response = await apiRequest(request, path, init, serverOrigin);
  if (!response.ok) {
    throw new ApiRequestError(response.status, path);
  }
  return schema.parse(await response.json());
}
