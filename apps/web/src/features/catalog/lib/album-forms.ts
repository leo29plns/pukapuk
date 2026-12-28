import { idSchema } from "@pukapuk/contract/common";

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

const messages: Record<string, string> = {
  title: "Ce nom n’est pas valable. Choisissez un nom de 1 à 200 caractères.",
  note: "Ce texte est trop long. Écrivez 500 caractères au plus.",
  selection: "Sélectionnez d’abord au moins un élément.",
  action: "L’action n’a pas abouti. Réessayez dans un instant.",
};

/** Explains the `error` query parameter set after a failed form. */
export function formErrorMessage(url: URL): string | undefined {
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
