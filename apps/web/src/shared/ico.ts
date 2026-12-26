interface IcoImage {
  /** Side of the square, below 256 pixels. */
  size: number;
  png: Buffer;
}

const HEADER_LENGTH = 6;
const ENTRY_LENGTH = 16;

/** Packs PNG images into one ICO file: a header, one entry per image, the images. */
export function encodeIco(images: readonly IcoImage[]): Buffer {
  const directory = Buffer.alloc(HEADER_LENGTH + ENTRY_LENGTH * images.length);
  directory.writeUInt16LE(1, 2);
  directory.writeUInt16LE(images.length, 4);
  let offset = directory.length;
  images.forEach(({ size, png }, index) => {
    const entry = HEADER_LENGTH + ENTRY_LENGTH * index;
    directory.writeUInt8(size, entry);
    directory.writeUInt8(size, entry + 1);
    directory.writeUInt16LE(1, entry + 4);
    directory.writeUInt16LE(32, entry + 6);
    directory.writeUInt32LE(png.length, entry + 8);
    directory.writeUInt32LE(offset, entry + 12);
    offset += png.length;
  });
  return Buffer.concat([directory, ...images.map(({ png }) => png)]);
}
