import type { User, UserCredentials } from "../entities/user.js";

/** Persistence port for identity users. */
export abstract class UsersRepository {
  abstract findById(id: string): User | null;
  abstract findByUsername(username: string): User | null;
  abstract findCredentialsByUsername(username: string): UserCredentials | null;
  abstract create(username: string, passwordHash: string): User;
  abstract setPasswordHash(id: string, passwordHash: string): void;
}
