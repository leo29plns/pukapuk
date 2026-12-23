import { cp, rm } from "node:fs/promises";

await rm(new URL("../dist/database/migrations", import.meta.url), {
  recursive: true,
  force: true,
});

await cp(
  new URL("../src/database/migrations", import.meta.url),
  new URL("../dist/database/migrations", import.meta.url),
  {
    recursive: true,
  },
);
