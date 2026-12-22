export interface ByteRange {
  start: number;
  end: number;
}

export class InvalidRangeError extends Error {
  constructor(readonly size: number) {
    super("The requested range is not satisfiable");
    this.name = "InvalidRangeError";
  }
}

export function resolveRange(
  header: string | undefined,
  size: number,
): ByteRange | null {
  if (header === undefined) {
    return null;
  }
  const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (match === null || size <= 0) {
    throw new InvalidRangeError(size);
  }

  const startValue = match[1] ?? "";
  const endValue = match[2] ?? "";
  if (startValue === "" && endValue === "") {
    throw new InvalidRangeError(size);
  }

  if (startValue === "") {
    const suffixLength = Number(endValue);
    if (suffixLength <= 0) {
      throw new InvalidRangeError(size);
    }
    return {
      start: Math.max(size - suffixLength, 0),
      end: size - 1,
    };
  }

  const start = Number(startValue);
  const requestedEnd = endValue === "" ? size - 1 : Number(endValue);
  if (start >= size || requestedEnd < start || Number.isNaN(requestedEnd)) {
    throw new InvalidRangeError(size);
  }
  return { start, end: Math.min(requestedEnd, size - 1) };
}
