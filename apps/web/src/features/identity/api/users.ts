import {
  apiUserPasswordPath,
  apiUserPath,
  apiUsersPath,
  type CreateUserInput,
  type ResetPasswordInput,
  type User,
  userSchema,
} from "@pukapuk/contract/identity";

import { apiCommand, apiData } from "../../../shared/api/server-client";

const json = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body),
});

export function listUsers(request: Request): Promise<User[]> {
  return apiData(request, apiUsersPath(), userSchema.array());
}

export function createUser(
  request: Request,
  input: CreateUserInput,
): Promise<void> {
  return apiCommand(request, apiUsersPath(), json("POST", input));
}

export function resetPassword(
  request: Request,
  userId: string,
  input: ResetPasswordInput,
): Promise<void> {
  return apiCommand(request, apiUserPasswordPath(userId), json("PUT", input));
}

export function deleteUser(request: Request, userId: string): Promise<void> {
  return apiCommand(request, apiUserPath(userId), { method: "DELETE" });
}
