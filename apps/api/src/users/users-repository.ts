import type { User } from "@pukapuk/shared";

export const USERS_REPOSITORY = Symbol("USERS_REPOSITORY");

export interface UserCredentials extends User {
  passwordHash: string;
}

export interface UsersRepository {
  findById(id: string): Promise<User | null>;
  findByUsername(username: string): Promise<User | null>;
  findCredentialsByUsername(username: string): Promise<UserCredentials | null>;
  create(username: string, passwordHash: string): Promise<User>;
}
