export const DATABASE_OPTIONS = Symbol("DATABASE_OPTIONS");

export interface DatabaseOptions {
  filename: string;
  migrationsDir?: string;
}
