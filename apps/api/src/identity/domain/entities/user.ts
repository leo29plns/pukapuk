export interface User {
  id: string;
  username: string;
  createdAt: string;
  isAdmin: boolean;
}

export interface UserCredentials extends User {
  passwordHash: string;
}

export interface Session {
  id: string;
  userId: string;
  createdAt: Date;
  expiresAt: Date;
  lastActiveAt: Date;
  mfa?: "pending" | "verified";
  metadata?: Record<string, unknown>;
  extra?: unknown;
}
