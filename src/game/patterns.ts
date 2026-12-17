import { cellKey, type CellCoord } from "./infiniteGrid";

export const GLIDER_PATTERN: readonly CellCoord[] = [
    { x: 1, y: 0 },
    { x: 2, y: 1 },
    { x: 0, y: 2 },
    { x: 1, y: 2 },
    { x: 2, y: 2 },
];

export function stampPattern(
    aliveCells: Set<string>,
    pattern: readonly CellCoord[],
    origin: CellCoord,
): Set<string> {
    const next = new Set(aliveCells);
    for (const offset of pattern) {
        next.add(cellKey(origin.x + offset.x, origin.y + offset.y));
    }
    return next;
}

export function createRandomRegion(
    minX: number,
    maxX: number,
    minY: number,
    maxY: number,
    aliveProbability = 0.25,
): Set<string> {
    const cells = new Set<string>();
    for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
            if (Math.random() < aliveProbability) {
                cells.add(cellKey(x, y));
            }
        }
    }
    return cells;
}