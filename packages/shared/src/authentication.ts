import { z } from "zod";

import { idSchema, isoDateTimeSchema, usernameSchema } from "./primitives.js";

/** Validates the public identity of a user. */
export const userSchema = z.object({
  id: idSchema,
  username: usernameSchema,
  createdAt: isoDateTimeSchema,
});

/** Validates credentials submitted to the login endpoint. */
export const loginInputSchema = z.object({
  username: usernameSchema,
  password: z.string().min(1).max(256),
});

/** Public identity of an authenticated user. */
export type User = z.infer<typeof userSchema>;
/** Credentials accepted by the login endpoint. */
export type LoginInput = z.infer<typeof loginInputSchema>;
