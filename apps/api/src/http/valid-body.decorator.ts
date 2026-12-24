import { Body, StandardSchemaValidationPipe } from "@nestjs/common";
import type { ZodType } from "zod";

/** Request body validated by a schema shared with the web application. */
export const ValidBody = (schema: ZodType): ParameterDecorator =>
  Body({ schema, pipes: [new StandardSchemaValidationPipe()] });
