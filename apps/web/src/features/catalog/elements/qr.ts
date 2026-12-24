import { encode, renderSVG } from "uqr";

export const MINIMUM_QR_PNG_SIZE = 1024;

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

export function qrPngMetrics(
  matrix: boolean[][],
  minimumSize = MINIMUM_QR_PNG_SIZE,
): { scale: number; size: number } {
  const modules = matrix.length;
  if (
    modules === 0 ||
    matrix.some((row) => row.length !== modules) ||
    !Number.isFinite(minimumSize) ||
    minimumSize <= 0
  ) {
    throw new Error("Invalid QR matrix or PNG size");
  }
  const scale = Math.max(1, Math.ceil(minimumSize / modules));
  return { scale, size: modules * scale };
}

export function drawQrMatrix(
  matrix: boolean[][],
  canvas: HTMLCanvasElement,
): number {
  const { scale, size } = qrPngMetrics(matrix);
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (context === null) {
    throw new Error("Canvas 2D is unavailable");
  }
  const styles = getComputedStyle(document.documentElement);
  const background = styles.getPropertyValue("--color-qr-background").trim();
  const foreground = styles.getPropertyValue("--color-qr-foreground").trim();
  if (background === "" || foreground === "") {
    throw new Error("QR color tokens are unavailable");
  }
  context.fillStyle = background;
  context.fillRect(0, 0, size, size);
  context.fillStyle = foreground;
  for (const [rowIndex, row] of matrix.entries()) {
    for (const [columnIndex, dark] of row.entries()) {
      if (dark) {
        context.fillRect(columnIndex * scale, rowIndex * scale, scale, scale);
      }
    }
  }
  return size;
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

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
