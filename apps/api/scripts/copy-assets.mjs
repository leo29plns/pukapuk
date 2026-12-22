import { cp } from "node:fs/promises";

await cp(
  new URL("../src/database/migrations", import.meta.url),
  new URL("../dist/database/migrations", import.meta.url),
  {
    recursive: true,
  },
);
