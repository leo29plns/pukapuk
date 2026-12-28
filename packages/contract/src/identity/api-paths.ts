/** Builds the login API path. */
export function apiLoginPath(): string {
  return "/api/auth/login";
}

/** Builds the logout API path. */
export function apiLogoutPath(): string {
  return "/api/auth/logout";
}

/** Builds the current-user API path. */
export function apiAuthMePath(): string {
  return "/api/auth/me";
}

/** Builds the password change API path. */
export function apiPasswordPath(): string {
  return "/api/auth/password";
}

/** Builds the API path of the accounts, for administrators. */
export function apiUsersPath(): string {
  return "/api/users";
}

/** Builds the API path of an account. */
export function apiUserPath(userId: string): string {
  return `${apiUsersPath()}/${encodeURIComponent(userId)}`;
}

/** Builds the API path that replaces the password of an account. */
export function apiUserPasswordPath(userId: string): string {
  return `${apiUserPath(userId)}/password`;
}
