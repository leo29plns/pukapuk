import { idSchema } from "@pukapuk/contract/common";

import { catalogMessages } from "../messages";

/** Page that receives the native forms acting on an album. */
export function albumActionPath(albumId: string): string {
  return `/album-actions/${encodeURIComponent(albumId)}`;
}

/** Actions of the native album forms. */
export const albumActions = [
  "describe",
  "sort",
  "delete-album",
  "cover",
  "delete-media",
  "retry-media",
  "cancel-processing",
] as const;

export type AlbumAction = (typeof albumActions)[number];

/** Explains the `error` query parameter set after a failed form. */
export function formErrorMessage(url: URL, locale: string): string | undefined {
  const messages: Record<string, string> = catalogMessages(locale).errors;
  const error = url.searchParams.get("error");
  return error === null ? undefined : (messages[error] ?? messages.action);
}

/** Reads the valid media ids checked in a form. */
export function selectedMediaIds(form: FormData): string[] {
  return form
    .getAll("mediaId")
    .filter((value) => idSchema.safeParse(value).success)
    .map(String);
}
