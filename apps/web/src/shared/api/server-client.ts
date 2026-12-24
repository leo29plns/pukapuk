import { getSecret } from "astro:env/server";
import type { ZodType } from "zod";

import {
  ApiRequestError,
  apiData as clientApiData,
  apiRequest as clientApiRequest,
} from "./client";
import { resolveApiOrigin } from "./origin";

export { ApiRequestError };

function apiOrigin(): string {
  return resolveApiOrigin({
    API_ORIGIN: getSecret("API_ORIGIN"),
    PORT: getSecret("PORT"),
  });
}

export function apiRequest(
  request: Request,
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  return clientApiRequest(request, path, init, apiOrigin());
}

export function apiData<T>(
  request: Request,
  path: string,
  schema: ZodType<T>,
  init: RequestInit = {},
): Promise<T> {
  return clientApiData(request, path, schema, init, apiOrigin());
}

/** Sends a request whose answer has no useful body. */
export async function apiCommand(
  request: Request,
  path: string,
  init: RequestInit,
): Promise<void> {
  const response = await apiRequest(request, path, init);
  if (!response.ok) {
    throw new ApiRequestError(response.status, path);
  }
}
