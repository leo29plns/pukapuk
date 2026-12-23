import { z } from "zod";

export const themeSchema = z.enum(["ios"]);
export const modeSchema = z.enum(["system", "light", "dark"]);
export const preferencesSchema = z.object({
  theme: themeSchema,
  mode: modeSchema,
});

export const themes = themeSchema.options;
export const modes = modeSchema.options;

export type Theme = z.infer<typeof themeSchema>;
export type Mode = z.infer<typeof modeSchema>;
export type Preferences = z.infer<typeof preferencesSchema>;
