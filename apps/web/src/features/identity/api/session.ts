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

import { jsonBody, readData } from "../../../shared/api/client";
import { apiRequest } from "../../../shared/api/server-client";

export async function currentUser(request: Request): Promise<User | null> {
  const response = await apiRequest(request, apiAuthMePath());
  return response.status === 401
    ? null
    : readData(response, apiAuthMePath(), userSchema);
}

export function login(request: Request, input: LoginInput): Promise<Response> {
  return apiRequest(request, apiLoginPath(), jsonBody("POST", input));
}

export function changePassword(
  request: Request,
  input: ChangePasswordInput,
): Promise<Response> {
  return apiRequest(request, apiPasswordPath(), jsonBody("PUT", input));
}

/** Passes the session cookie of an API response on to the browser. */
export function withSessionCookie(response: Response): Record<string, string> {
  const cookie = response.headers.get("set-cookie");
  return cookie === null ? {} : { "set-cookie": cookie };
}

export function logout(request: Request): Promise<Response> {
  return apiRequest(request, apiLogoutPath(), { method: "POST" });
}
