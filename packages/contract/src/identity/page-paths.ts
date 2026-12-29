import { isInternalPath } from "../common/index.js";

/** Builds the login path with an optional validated return path. */
export function loginPath(next?: string): string {
  if (next !== undefined && !isInternalPath(next)) {
    throw new Error("The next path must be internal");
  }

  return next === undefined
    ? "/login"
    : `/login?next=${encodeURIComponent(next)}`;
}

/** Builds the account page path. */
export function accountPath(): string {
  return "/compte";
}

/** Builds the path of the accounts, for administrators. */
export function usersPath(): string {
  return "/utilisateurs";
}

/** Builds the management page path of an account. */
export function userPath(userId: string): string {
  return `${usersPath()}/${encodeURIComponent(userId)}`;
}
