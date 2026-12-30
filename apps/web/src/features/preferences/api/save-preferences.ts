import { apiRequest, requireSuccess } from "../../../shared/api/client";

export async function savePreferences(form: FormData): Promise<void> {
  const path = "/preferences";
  requireSuccess(await apiRequest(path, { method: "POST", body: form }), path);
}
