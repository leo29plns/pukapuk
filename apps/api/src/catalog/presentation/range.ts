export interface ByteRange {
  start: number;
  end: number;
}

/**
 * Resolves a Range header against a file size.
 *
 * @returns null when the whole file must be sent: HTTP asks servers to ignore
 * malformed headers and unknown units, and allows ignoring multiple ranges.
 * "unsatisfiable" calls for a 416 response.
 */
export function resolveRange(
  header: string | undefined,
  size: number,
): ByteRange | "unsatisfiable" | null {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header?.trim() ?? "");
  const [, first = "", last = ""] = match ?? [];
  if (first === "" && last === "") {
    return null;
  }
  if (first === "") {
    const length = Math.min(Number(last), size);
    return length === 0
      ? "unsatisfiable"
      : { start: size - length, end: size - 1 };
  }

  const start = Number(first);
  const end = last === "" ? Number.POSITIVE_INFINITY : Number(last);
  if (end < start) {
    return null;
  }
  return start >= size
    ? "unsatisfiable"
    : { start, end: Math.min(end, size - 1) };
}
