import type { User, UserCredentials } from "../entities/user.js";

/** Persistence port for identity users. */
export abstract class UsersRepository {
  abstract findById(id: string): User | null;
  abstract findByUsername(username: string): User | null;
  abstract findCredentialsByUsername(username: string): UserCredentials | null;
  /** Returns every account, in alphabetical order. */
  abstract list(): User[];
  abstract create(
    username: string,
    passwordHash: string,
    isAdmin: boolean,
  ): User;
  abstract setAdmin(id: string, isAdmin: boolean): void;
  /** Also removes the sessions and the favorites of the account. */
  abstract delete(id: string): void;
  abstract setPasswordHash(id: string, passwordHash: string): void;
}
