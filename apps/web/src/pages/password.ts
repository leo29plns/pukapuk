import {
  accountPath,
  changePasswordInputSchema,
} from "@pukapuk/contract/identity";
import type { APIRoute } from "astro";

import {
  changePassword,
  withSessionCookie,
} from "../features/identity/api/session";
import { seeOther, withParameter } from "../shared/lib/navigation";

const errors: Record<number, string> = { 403: "password", 429: "throttle" };

const failed = (error: string): Response =>
  seeOther(withParameter(accountPath(), "error", error));

export const POST: APIRoute = async ({ request }) => {
  const form = await request.formData();
  const input = changePasswordInputSchema.safeParse({
    currentPassword: form.get("currentPassword"),
    newPassword: form.get("newPassword"),
  });
  if (!input.success) {
    return failed("length");
  }
  let response: Response;
  try {
    response = await changePassword(request, input.data);
  } catch {
    return failed("unavailable");
  }
  if (!response.ok) {
    return failed(errors[response.status] ?? "unavailable");
  }
  return seeOther(
    withParameter(accountPath(), "changed", "password"),
    withSessionCookie(response),
  );
};
