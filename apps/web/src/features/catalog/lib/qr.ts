import { encode, renderSVG } from "uqr";

const MINIMUM_QR_PNG_SIZE = 1024;

const options = {
  ecc: "M",
  border: 4,
  boostEcc: true,
} as const;

export function qrSvg(value: string): string {
  return renderSVG(value, { ...options, pixelSize: 8 });
}

export function qrMatrix(value: string): boolean[][] {
  return encode(value, options).data;
}

/** Black on white, whatever the theme: scanners need it. */
export function drawQrMatrix(
  matrix: boolean[][],
  canvas: HTMLCanvasElement,
): void {
  const scale = Math.ceil(MINIMUM_QR_PNG_SIZE / matrix.length);
  const size = matrix.length * scale;
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (context === null) {
    throw new Error("Canvas 2D is unavailable");
  }
  context.fillStyle = "white";
  context.fillRect(0, 0, size, size);
  context.fillStyle = "black";
  for (const [rowIndex, row] of matrix.entries()) {
    for (const [columnIndex, dark] of row.entries()) {
      if (dark) {
        context.fillRect(columnIndex * scale, rowIndex * scale, scale, scale);
      }
    }
  }
}

export function qrFilename(
  value: string,
  extension: "svg" | "png",
  fallback = "pukapuk",
): string {
  const normalize = (input: string): string =>
    input
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  const base = normalize(value) || normalize(fallback) || "pukapuk";
  return `${base}.${extension}`;
}
