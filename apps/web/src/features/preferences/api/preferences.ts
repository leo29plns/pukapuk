import {
  type Preferences,
  preferencesSchema,
} from "@pukapuk/contract/preferences";

import { negotiateLocale } from "../../../shared/lib/i18n";

export const PREFERENCES_COOKIE = "pukapuk_preferences";
export const DEFAULT_PREFERENCES: Preferences = {
  theme: "ios",
  mode: "system",
  language: "system",
};

export function readPreferences(cookieHeader: string | null): Preferences {
  const prefix = `${PREFERENCES_COOKIE}=`;
  const pair = cookieHeader
    ?.split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix));
  if (pair === undefined) {
    return DEFAULT_PREFERENCES;
  }
  const [theme, mode, language] = pair.slice(prefix.length).split(".");
  const parsed = preferencesSchema.safeParse({ theme, mode, language });
  return parsed.success ? parsed.data : DEFAULT_PREFERENCES;
}

/** Returns the locale to answer a request in. */
export function requestLocale({ headers }: Request): string {
  const { language } = readPreferences(headers.get("cookie"));
  return negotiateLocale(language, headers.get("accept-language"));
}

export function serializePreferences({
  theme,
  mode,
  language,
}: Preferences): string {
  return [theme, mode, language].join(".");
}

export function preferencesSetCookie(
  preferences: Preferences,
  secure: boolean,
): string {
  const secureAttribute = secure ? "; Secure" : "";
  return `${PREFERENCES_COOKIE}=${serializePreferences(preferences)}; Max-Age=31536000; Path=/; HttpOnly; SameSite=Lax${secureAttribute}`;
}
