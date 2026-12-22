import { z } from "zod";

import { idSchema, isoDateTimeSchema, usernameSchema } from "./primitives.js";

export const userSchema = z.object({
  id: idSchema,
  username: usernameSchema,
  createdAt: isoDateTimeSchema,
});

export const loginInputSchema = z.object({
  username: usernameSchema,
  password: z.string().min(1).max(256),
});

export type User = z.infer<typeof userSchema>;
export type LoginInput = z.infer<typeof loginInputSchema>;
