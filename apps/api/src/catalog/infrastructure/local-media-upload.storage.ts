import { createHash, randomUUID } from "node:crypto";
import { createReadStream } from "node:fs";
import { mkdir, open, rename, rm } from "node:fs/promises";
import { basename, dirname, join } from "node:path";

import { Injectable, UnsupportedMediaTypeException } from "@nestjs/common";
import { LibraryPaths } from "../domain/ports/library-paths.js";
import type {
  DetectedMedia,
  TrashMove,
} from "../domain/ports/media-upload-storage.js";
import { MediaUploadStorage } from "../domain/ports/media-upload-storage.js";

const HEIC_BRANDS = new Set([
  "heic",
  "heix",
  "hevc",
  "hevx",
  "heim",
  "heis",
  "hevm",
  "hevs",
]);
const VIDEO_BRANDS = new Set([
  "isom",
  "iso2",
  "iso3",
  "iso4",
  "iso5",
  "iso6",
  "mp41",
  "mp42",
  "avc1",
  "dash",
  "m4v",
]);

@Injectable()
export class LocalMediaUploadStorage extends MediaUploadStorage {
  constructor(private readonly paths: LibraryPaths) {
    super();
  }

  async inspect(path: string): Promise<DetectedMedia> {
    const handle = await open(path, "r");
    let header: Buffer;
    try {
      const { bytesRead, buffer } = await handle.read(
        Buffer.alloc(32),
        0,
        32,
        0,
      );
      header = buffer.subarray(0, bytesRead);
    } finally {
      await handle.close();
    }

    if (
      header.length >= 3 &&
      header[0] === 0xff &&
      header[1] === 0xd8 &&
      header[2] === 0xff
    ) {
      return { kind: "photo", extension: ".jpg" };
    }
    if (
      header.length >= 8 &&
      header
        .subarray(0, 8)
        .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    ) {
      return { kind: "photo", extension: ".png" };
    }
    if (
      header.length >= 12 &&
      header.toString("ascii", 0, 4) === "RIFF" &&
      header.toString("ascii", 8, 12) === "WEBP"
    ) {
      return { kind: "photo", extension: ".webp" };
    }
    if (header.length >= 16 && header.toString("ascii", 4, 8) === "ftyp") {
      const brand = header.toString("ascii", 8, 12).trim().toLowerCase();
      const compatible =
        header
          .subarray(16)
          .toString("ascii")
          .match(/.{4}/g)
          ?.map((value) => value.trim().toLowerCase()) ?? [];
      const brands = [brand, ...compatible];
      if (brands.some((value) => HEIC_BRANDS.has(value))) {
        return { kind: "photo", extension: ".heic" };
      }
      if (brand === "qt") {
        return { kind: "video", extension: ".mov" };
      }
      if (brands.some((value) => VIDEO_BRANDS.has(value))) {
        return { kind: "video", extension: ".mp4" };
      }
    }
    throw new UnsupportedMediaTypeException(
      "The file content is not a supported photo or video",
    );
  }

  async hash(path: string): Promise<string> {
    const hash = createHash("sha256");
    for await (const chunk of createReadStream(path)) {
      hash.update(chunk as Buffer);
    }
    return hash.digest("hex");
  }

  async moveToAlbum(
    path: string,
    sourceDir: string,
    id: string,
    extension: string,
  ): Promise<string> {
    const directory = join(this.paths.libraryDir, sourceDir);
    await mkdir(directory, { recursive: true });
    const filename = `${id}${extension}`;
    await rename(path, join(directory, filename));
    return `${sourceDir}/${filename}`;
  }

  async moveToTrash(paths: readonly string[]): Promise<TrashMove[]> {
    await mkdir(this.paths.trashDir, { recursive: true });
    const moves: TrashMove[] = [];
    for (const path of paths) {
      const destination = join(
        this.paths.trashDir,
        `${randomUUID()}-${basename(path)}`,
      );
      try {
        await rename(path, destination);
        moves.push({ from: path, to: destination });
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
          throw error;
        }
      }
    }
    return moves;
  }

  async restoreFromTrash(moves: readonly TrashMove[]): Promise<void> {
    for (const move of [...moves].reverse()) {
      try {
        await mkdir(dirname(move.from), { recursive: true });
        await rename(move.to, move.from);
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
          throw error;
        }
      }
    }
  }

  async remove(path: string): Promise<void> {
    await rm(path, { force: true, recursive: true });
  }
}
