import type { NestNodeApplication } from "@nestjs/platform-node";

/** A form sends one field per selected photo; the default stops at 1000. */
export function acceptLargeSelections(app: NestNodeApplication): void {
  app.useBodyParser("urlencoded", {
    extended: true,
    parameterLimit: 20_000,
    limit: "1mb",
  });
}
