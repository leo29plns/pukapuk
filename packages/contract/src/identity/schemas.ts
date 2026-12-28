import { z } from "zod";

import { idSchema, isoDateTimeSchema } from "../common/index.js";

export const PASSWORD_MIN_LENGTH = 8;

/** Validates a display username. */
export const usernameSchema = z
  .string()
  .trim()
  .min(1)
  .max(64)
  .regex(/^[\p{L}\p{N}._-]+$/u);

/** Validates the public identity of a user. */
export const userSchema = z.object({
  id: idSchema,
  username: usernameSchema,
  createdAt: isoDateTimeSchema,
  /** Administrators manage the accounts. */
  isAdmin: z.boolean(),
});

/** Validates credentials submitted to the login endpoint. */
export const loginInputSchema = z.object({
  username: usernameSchema,
  password: z.string().min(1).max(256),
});

/** The length follows the NIST and OWASP advice. */
const newPasswordSchema = z.string().min(PASSWORD_MIN_LENGTH).max(256);

/** Validates a password change. */
export const changePasswordInputSchema = z.object({
  currentPassword: z.string().min(1).max(256),
  newPassword: newPasswordSchema,
});

/** Validates the account that an administrator creates. */
export const createUserInputSchema = z.object({
  username: usernameSchema,
  password: newPasswordSchema,
});

/** Validates the password that an administrator gives to someone. */
export const resetPasswordInputSchema = z.object({
  newPassword: newPasswordSchema,
});

/** Public identity of an authenticated user. */
export type User = z.infer<typeof userSchema>;
/** Credentials accepted by the login endpoint. */
export type LoginInput = z.infer<typeof loginInputSchema>;
/** Passwords accepted by the password change endpoint. */
export type ChangePasswordInput = z.infer<typeof changePasswordInputSchema>;
/** Account created by an administrator. */
export type CreateUserInput = z.infer<typeof createUserInputSchema>;
/** Password given by an administrator. */
export type ResetPasswordInput = z.infer<typeof resetPasswordInputSchema>;
