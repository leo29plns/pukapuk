import { mkdir, mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

import sharp from "sharp";
import { describe, expect, it } from "vitest";

import { puka } from "../helpers/puka.js";

describe("library:import command", () => {
  it("imports once and skips the same file on a second process", async () => {
    const directory = await mkdtemp(join(tmpdir(), "pukapuk-import-cli-"));
    try {
      const albumDirectory = join(directory, "library", "Été");
      await mkdir(albumDirectory, { recursive: true });
      const originalPath = join(albumDirectory, "photo.jpg");
      await sharp({
        create: {
          width: 32,
          height: 16,
          channels: 3,
          background: { r: 10, g: 20, b: 30 },
        },
      })
        .withExif({ IFD2: { DateTimeOriginal: "2024:05:06 07:08:09" } })
        .jpeg()
        .toFile(originalPath);
      const original = await readFile(originalPath);

      const first = await puka(directory, ["library:import"]);
      expect(first).toMatchObject({ code: 0, stderr: "" });
      expect(first.stdout).toContain("1 imported, 0 skipped, 0 failed");
      const second = await puka(directory, ["library:import"]);
      expect(second).toMatchObject({ code: 0, stderr: "" });
      expect(second.stdout).toContain("0 imported, 1 skipped, 0 failed");
      expect(await readFile(originalPath)).toEqual(original);
      // Checked on the built command: Vitest resolves CommonJS packages more
      // leniently than Node and once hid an unreadable capture date.
      using database = new DatabaseSync(
        join(directory, "db", "gallery.sqlite"),
      );
      expect(database.prepare("SELECT taken_at FROM media").get()).toEqual({
        taken_at: new Date("2024-05-06T07:08:09").toISOString(),
      });
      // The display file, the thumbnail and the private folder of the disk.
      expect(await readdir(join(directory, "derived"))).toHaveLength(3);
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });
});
