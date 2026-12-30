import { getSecret } from "astro:env/server";
import type { ZodType } from "zod";

import {
  apiRequest as clientApiRequest,
  readData,
  requireSuccess,
} from "./client";
import { resolveApiOrigin } from "./origin";

function apiOrigin(): string {
  return resolveApiOrigin({
    API_ORIGIN: getSecret("API_ORIGIN"),
    PORT: getSecret("PORT"),
  });
}

/** Asks the API in the name of the visitor who sent `request`. */
export function apiRequest(
  request: Request,
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  const headers = new Headers(init.headers);
  const cookie = request.headers.get("cookie");
  if (cookie !== null) {
    headers.set("cookie", cookie);
  }
  return clientApiRequest(path, { ...init, headers }, apiOrigin());
}

export async function apiData<T>(
  request: Request,
  path: string,
  schema: ZodType<T>,
  init?: RequestInit,
): Promise<T> {
  return readData(await apiRequest(request, path, init), path, schema);
}

/** Sends a request whose answer has no useful body. */
export async function apiCommand(
  request: Request,
  path: string,
  init: RequestInit,
): Promise<void> {
  requireSuccess(await apiRequest(request, path, init), path);
}
