import { z } from "zod";

/** Validates the available visual themes. */
export const themeSchema = z.enum(["ios"]);
/** Validates the available color modes. */
export const modeSchema = z.enum(["system", "light", "dark"]);
/** Validates the persisted display preferences. */
export const preferencesSchema = z.object({
  theme: themeSchema,
  mode: modeSchema,
});

/** Available visual themes. */
export const themes = themeSchema.options;
/** Available color modes. */
export const modes = modeSchema.options;

/** Visual theme identifier. */
export type Theme = z.infer<typeof themeSchema>;
/** Color mode identifier. */
export type Mode = z.infer<typeof modeSchema>;
/** Persisted display preferences. */
export type Preferences = z.infer<typeof preferencesSchema>;
