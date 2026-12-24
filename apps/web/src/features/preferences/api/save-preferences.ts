import { ApiRequestError, apiRequest } from "../../../shared/api/client";

export async function savePreferences(form: FormData): Promise<void> {
  const path = "/preferences";
  const response = await apiRequest(undefined, path, {
    method: "POST",
    body: form,
  });
  if (!response.ok) {
    throw new ApiRequestError(response.status, path);
  }
}
