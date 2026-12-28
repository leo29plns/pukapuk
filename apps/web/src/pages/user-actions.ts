import { idSchema } from "@pukapuk/contract/common";
import {
  createUserInputSchema,
  resetPasswordInputSchema,
  userPath,
  usersPath,
} from "@pukapuk/contract/identity";
import type { APIRoute } from "astro";

import {
  createUser,
  deleteUser,
  resetPassword,
} from "../features/identity/api/users";
import { ApiRequestError } from "../shared/api/client";
import { seeOther, withParameter } from "../shared/lib/navigation";

const failed = (path: string, error: string): string =>
  withParameter(path, "error", error);

/** Each action returns the page to show next. The API checks who asks. */
async function run(request: Request, form: FormData): Promise<string> {
  const action = form.get("action");
  if (action === "create") {
    const input = createUserInputSchema.safeParse({
      username: form.get("username"),
      password: form.get("password"),
    });
    if (!input.success) {
      const [issue] = input.error.issues;
      return failed(
        usersPath(),
        issue?.path[0] === "username" ? "username" : "length",
      );
    }
    try {
      await createUser(request, input.data);
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 409) {
        return failed(usersPath(), "taken");
      }
      throw error;
    }
    return withParameter(usersPath(), "done", "created");
  }

  const userId = idSchema.parse(form.get("userId"));
  if (action === "password") {
    const input = resetPasswordInputSchema.safeParse({
      newPassword: form.get("newPassword"),
    });
    if (!input.success) {
      return failed(userPath(userId), "length");
    }
    await resetPassword(request, userId, input.data);
    return withParameter(userPath(userId), "done", "password");
  }
  if (action === "delete") {
    await deleteUser(request, userId);
    return withParameter(usersPath(), "done", "deleted");
  }
  throw new Error("Unknown action");
}

export const POST: APIRoute = async ({ request }) => {
  try {
    return seeOther(await run(request, await request.formData()));
  } catch {
    return seeOther(failed(usersPath(), "unavailable"));
  }
};
