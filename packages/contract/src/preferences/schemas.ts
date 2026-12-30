import { z } from "zod";

/** Validates the available visual themes. */
export const themeSchema = z.enum(["ios"]);
/** Validates the available color modes. */
export const modeSchema = z.enum(["system", "light", "dark"]);
/** Validates the languages of the site. */
export const languageSchema = z.enum(["en", "fr"]);
/** Validates the choice of a language, or of the one of the browser. */
export const languageChoiceSchema = z.enum([
  "system",
  ...languageSchema.options,
]);
/** Validates the persisted display preferences. */
export const preferencesSchema = z.object({
  theme: themeSchema,
  mode: modeSchema,
  /** Missing from what was saved before the site had several languages. */
  language: languageChoiceSchema.default("system"),
});

/** Available visual themes. */
export const themes = themeSchema.options;
/** Available color modes. */
export const modes = modeSchema.options;
/** Available choices of language. */
export const languageChoices = languageChoiceSchema.options;

/** Visual theme identifier. */
export type Theme = z.infer<typeof themeSchema>;
/** Color mode identifier. */
export type Mode = z.infer<typeof modeSchema>;
/** Language that the site is translated into. */
export type Language = z.infer<typeof languageSchema>;
/** Chosen language, or the one of the browser. */
export type LanguageChoice = z.infer<typeof languageChoiceSchema>;
/** Persisted display preferences. */
export type Preferences = z.infer<typeof preferencesSchema>;
