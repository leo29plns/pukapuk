import { describe, expect, it } from "vitest";

import {
  drawQrMatrix,
  qrFilename,
  qrMatrix,
  qrSvg,
} from "../../src/features/catalog/lib/qr";

describe("QR generation", () => {
  const value =
    "https://gallery.test/albums/00000000-0000-4000-8000-000000000010";

  it("renders different SVGs with a white margin", () => {
    const svg = qrSvg(value);
    expect(svg).toContain("<svg");
    expect(svg).toContain('fill="white"');
    expect(svg).toContain('fill="black"');
    expect(svg).not.toBe(qrSvg("https://gallery.test/albums/voyage"));
    const matrix = qrMatrix(value);
    expect(matrix.length).toBeGreaterThan(20);
    expect(matrix.every((row) => row.length === matrix.length)).toBe(true);
  });

  it("draws a white background and every dark module", () => {
    const matrix = qrMatrix(value);
    const rectangles: number[][] = [];
    const context = {
      fillStyle: "",
      fillRect: (...args: number[]) => rectangles.push(args),
    } as unknown as CanvasRenderingContext2D;
    const canvas = {
      width: 0,
      height: 0,
      getContext: () => context,
    } as unknown as HTMLCanvasElement;

    drawQrMatrix(matrix, canvas);
    const size = canvas.width;
    const darkModules = matrix.flat().filter(Boolean).length;
    expect(canvas.height).toBe(size);
    expect(size).toBeGreaterThanOrEqual(1024);
    expect(size % matrix.length).toBe(0);
    expect(rectangles).toHaveLength(darkModules + 1);
    expect(rectangles[0]).toEqual([0, 0, size, size]);
  });

  it("creates safe title-based download names", () => {
    expect(qrFilename("Été 2026", "png")).toBe("ete-2026.png");
    expect(qrFilename("***", "svg")).toBe("pukapuk.svg");
    expect(
      qrFilename("***", "svg", "00000000-0000-4000-8000-000000000010"),
    ).toBe("00000000-0000-4000-8000-000000000010.svg");
  });
});
