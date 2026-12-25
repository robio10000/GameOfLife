export type CellKey = number;

export interface CellCoord {
  readonly x: number;
  readonly y: number;
}

// 26-bit signed coordinates per axis (52 bits total, fits safely in IEEE 754 Number.MAX_SAFE_INTEGER)
const COORD_STRIDE = 2 ** 26;
const COORD_OFFSET = 2 ** 25;

export const MIN_CELL_COORD = -COORD_OFFSET;
export const MAX_CELL_COORD = COORD_OFFSET - 1;

export function cellKey(x: number, y: number): CellKey {
  return (y + COORD_OFFSET) * COORD_STRIDE + (x + COORD_OFFSET);
}

export function unpackCellX(key: CellKey): number {
  return (key % COORD_STRIDE) - COORD_OFFSET;
}

export function unpackCellY(key: CellKey): number {
  return Math.floor(key / COORD_STRIDE) - COORD_OFFSET;
}

export function parseCellKey(key: CellKey): CellCoord {
  return { x: unpackCellX(key), y: unpackCellY(key) };
}

export function stepInfiniteGrid(
  aliveCells: ReadonlySet<CellKey>,
): Set<CellKey> {
  const neighborCounts = new Map<CellKey, number>();

  for (const key of aliveCells) {
    const x = unpackCellX(key);
    const y = unpackCellY(key);

    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        const nKey = cellKey(x + dx, y + dy);
        neighborCounts.set(nKey, (neighborCounts.get(nKey) ?? 0) + 1);
      }
    }
  }

  const nextAlive = new Set<CellKey>();

  for (const [key, count] of neighborCounts.entries()) {
    const isAlive = aliveCells.has(key);
    if (count === 3 || (isAlive && count === 2)) {
      nextAlive.add(key);
    }
  }

  return nextAlive;
}
