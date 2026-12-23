import { getSecret } from "astro:env/server";
import type { ZodType } from "zod";

import {
  apiData as clientApiData,
  apiRequest as clientApiRequest,
} from "./client";
import { resolveApiOrigin } from "./origin";

export { ApiRequestError } from "./client";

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
