import { Param, StandardSchemaValidationPipe } from "@nestjs/common";
import { idSchema } from "@pukapuk/shared";

/** Route identifier, rejected with a 400 when it is not a UUID. */
export const IdParam = (name = "id"): ParameterDecorator =>
  Param(name, {
    schema: idSchema,
    pipes: [new StandardSchemaValidationPipe()],
  });
