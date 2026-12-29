import {
  apiAuthMePath,
  apiLoginPath,
  apiLogoutPath,
  apiPasswordPath,
  type ChangePasswordInput,
  type LoginInput,
  type User,
  userSchema,
} from "@pukapuk/contract/identity";

import { ApiRequestError, apiRequest } from "../../../shared/api/server-client";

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

export function login(request: Request, input: LoginInput): Promise<Response> {
  return apiRequest(request, apiLoginPath(), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  });
}

export function changePassword(
  request: Request,
  input: ChangePasswordInput,
): Promise<Response> {
  return apiRequest(request, apiPasswordPath(), {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  });
}

/** Passes the session cookie of an API response on to the browser. */
export function withSessionCookie(response: Response): Record<string, string> {
  const cookie = response.headers.get("set-cookie");
  return cookie === null ? {} : { "set-cookie": cookie };
}

export function logout(request: Request): Promise<Response> {
  return apiRequest(request, apiLogoutPath(), { method: "POST" });
}
