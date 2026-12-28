import {
  type Preferences,
  preferencesSchema,
} from "@pukapuk/contract/preferences";

export const PREFERENCES_COOKIE = "pukapuk_preferences";
export const DEFAULT_PREFERENCES: Preferences = {
  theme: "ios",
  mode: "system",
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
  const value = pair.slice(prefix.length);
  const separator = value.indexOf(".");
  const parsed = preferencesSchema.safeParse({
    theme: value.slice(0, separator),
    mode: value.slice(separator + 1),
  });
  return parsed.success ? parsed.data : DEFAULT_PREFERENCES;
}

export function serializePreferences(preferences: Preferences): string {
  return `${preferences.theme}.${preferences.mode}`;
}

export function preferencesSetCookie(
  preferences: Preferences,
  secure: boolean,
): string {
  const secureAttribute = secure ? "; Secure" : "";
  return `${PREFERENCES_COOKIE}=${serializePreferences(preferences)}; Max-Age=31536000; Path=/; HttpOnly; SameSite=Lax${secureAttribute}`;
}
