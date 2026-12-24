import { afterEach, describe, expect, it, vi } from "vitest";

import {
  drawQrMatrix,
  qrFilename,
  qrMatrix,
  qrPngMetrics,
  qrSvg,
} from "../src/features/catalog/elements/qr.js";

describe("QR generation", () => {
  const value =
    "https://gallery.test/albums/00000000-0000-4000-8000-000000000010";

  afterEach(() => {
    vi.unstubAllGlobals();
  });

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

  it("uses an integer scale and at least 1024 PNG modules", () => {
    const matrix = qrMatrix(value);
    const metrics = qrPngMetrics(matrix);
    expect(metrics.scale).toBeGreaterThanOrEqual(1);
    expect(Number.isInteger(metrics.scale)).toBe(true);
    expect(metrics.size).toBeGreaterThanOrEqual(1024);
    expect(metrics.size).toBe(matrix.length * metrics.scale);
    expect(() => qrPngMetrics([[true, false], [true]])).toThrow("Invalid QR");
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

    vi.stubGlobal("document", { documentElement: {} });
    vi.stubGlobal("getComputedStyle", () => ({
      getPropertyValue: (name: string) =>
        name === "--color-qr-background" ? "#ffffff" : "#000000",
    }));
    const size = drawQrMatrix(matrix, canvas);
    const darkModules = matrix.flat().filter(Boolean).length;
    expect(canvas.width).toBe(size);
    expect(canvas.height).toBe(size);
    expect(size).toBeGreaterThanOrEqual(1024);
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
