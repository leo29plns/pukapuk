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
  /** Processor cores a conversion may use; the site shares the others. */
  CONVERSION_THREADS: z.coerce.number().int().positive().max(64).default(1),
  /** Keeps the photos and videos in this bucket instead of DATA_DIR. */
  S3_BUCKET: z.string().min(1).optional(),
  /** Address of a service other than Amazon. */
  S3_ENDPOINT: z.url({ protocol: /^https?$/ }).optional(),
  S3_REGION: z.string().min(1).optional(),
  S3_ACCESS_KEY_ID: z.string().min(1).optional(),
  S3_SECRET_ACCESS_KEY: z.string().min(1).optional(),
  WEB_DIST_DIR: z.string().min(1).optional(),
  WEB_ALLOWED_HOSTS: z.string().default(""),
  TRUST_PROXY: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
});

export type Environment = z.infer<typeof envSchema>;
