import { z } from "zod";

/** Validates the error envelope returned by the API. */
export const apiErrorSchema = z.object({
  statusCode: z.number().int().min(400).max(599),
  message: z.string().min(1),
  error: z.string().min(1),
});

/** Error envelope returned by the API. */
export type ApiError = z.infer<typeof apiErrorSchema>;
