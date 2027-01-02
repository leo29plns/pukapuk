import {
  apiUserPasswordPath,
  apiUserPath,
  apiUsersPath,
  type CreateUserInput,
  type ResetPasswordInput,
  type User,
  userSchema,
} from "@pukapuk/contract/identity";

import { jsonBody } from "../../../shared/api/client";
import { apiCommand, apiData } from "../../../shared/api/server-client";

export function listUsers(request: Request): Promise<User[]> {
  return apiData(request, apiUsersPath(), userSchema.array());
}

export function createUser(
  request: Request,
  input: CreateUserInput,
): Promise<void> {
  return apiCommand(request, apiUsersPath(), jsonBody("POST", input));
}

export function resetPassword(
  request: Request,
  userId: string,
  input: ResetPasswordInput,
): Promise<void> {
  return apiCommand(
    request,
    apiUserPasswordPath(userId),
    jsonBody("PUT", input),
  );
}

export function deleteUser(request: Request, userId: string): Promise<void> {
  return apiCommand(request, apiUserPath(userId), { method: "DELETE" });
}
