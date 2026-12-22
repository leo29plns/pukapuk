import { apiAuthMePath, type User, userSchema } from "@pukapuk/shared";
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
  request: Request,
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set("accept", "application/json");
  const cookie = request.headers.get("cookie");
  if (cookie !== null) {
    headers.set("cookie", cookie);
  }
  const origin = process.env.API_ORIGIN ?? "http://127.0.0.1:3000";
  return fetch(new URL(path, origin), {
    cache: "no-store",
    ...init,
    headers,
    redirect: "manual",
  });
}

export async function apiData<T>(
  request: Request,
  path: string,
  schema: ZodType<T>,
): Promise<T> {
  const response = await apiRequest(request, path);
  if (!response.ok) {
    throw new ApiRequestError(response.status, path);
  }
  return schema.parse(await response.json());
}

export async function currentUser(request: Request): Promise<User | null> {
  const response = await apiRequest(request, apiAuthMePath());
  if (response.status === 401) {
    return null;
  }
  if (!response.ok) {
    throw new ApiRequestError(response.status, apiAuthMePath());
  }
  return userSchema.parse(await response.json());
}
