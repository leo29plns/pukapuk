import { z } from "zod";

export const envSchema = z.object({
  PORT: z.coerce.number().int().min(0).max(65_535).default(3000),
  HOST: z.string().min(1).default("127.0.0.1"),
  DATA_DIR: z.string().min(1).default("/data"),
  MAX_UPLOAD_BYTES: z.coerce
    .number()
    .int()
    .positive()
    .max(1024 ** 4)
    .default(8 * 1024 ** 3),
  TRASH_RETENTION_DAYS: z.coerce.number().positive().optional(),
  WEB_DIST_DIR: z.string().min(1).optional(),
  WEB_ALLOWED_HOSTS: z.string().min(1).default("127.0.0.1,localhost"),
  TRUST_PROXY: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
});

export type Environment = z.infer<typeof envSchema>;
