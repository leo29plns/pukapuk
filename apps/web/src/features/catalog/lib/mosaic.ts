export interface TileSpan {
  columns: 1 | 2;
  rows: 1 | 2;
}

const single: TileSpan = { columns: 1, rows: 1 };
const double: TileSpan = { columns: 2, rows: 2 };

const evenBlock: readonly TileSpan[] = [
  double,
  single,
  single,
  single,
  single,
  single,
];
const oddBlock: readonly TileSpan[] = [
  single,
  double,
  single,
  single,
  single,
  single,
];

/**
 * Returns the span of a tile. Blocks of six tiles with one large tile fill whole
 * rows of three or six columns, so the visual order always follows the document
 * order and only the last row can be incomplete.
 */
export function mediaTileSpan(index: number, mediaCount: number): TileSpan {
  const blockStart = Math.floor(index / 6) * 6;
  if (mediaCount - blockStart < evenBlock.length) {
    return single;
  }
  const block = Math.floor(index / 6) % 2 === 0 ? evenBlock : oddBlock;
  return block[index - blockStart] ?? single;
}
