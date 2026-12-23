export type CellKey = `${number},${number}`;

export interface CellCoord {
  readonly x: number;
  readonly y: number;
}

export function cellKey(x: number, y: number): CellKey {
  return `${x},${y}`;
}

export function parseCellKey(key: CellKey): CellCoord {
  const [xStr, yStr] = key.split(",");
  return { x: Number(xStr), y: Number(yStr) };
}

export function stepInfiniteGrid(
  aliveCells: ReadonlySet<CellKey>,
): Set<CellKey> {
  const neighborCounts = new Map<CellKey, number>();

  for (const key of aliveCells) {
    const { x, y } = parseCellKey(key);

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
