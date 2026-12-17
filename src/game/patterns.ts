import { cellKey, type CellCoord } from "./infiniteGrid";

export type PatternId =
    | "glider"
    | "lwss"
    | "blinker"
    | "toad"
    | "beacon"
    | "pulsar"
    | "rPentomino"
    | "acorn"
    | "gosperGliderGun";

export interface PatternDefinition {
    id: PatternId;
    cells: readonly CellCoord[];
}

function fromCoords(pairs: readonly [number, number][]): readonly CellCoord[] {
    return pairs.map(([x, y]) => ({ x, y }));
}

export const GLIDER_PATTERN: readonly CellCoord[] = fromCoords([
    [1, 0],
    [2, 1],
    [0, 2],
    [1, 2],
    [2, 2],
]);

export const LWSS_PATTERN: readonly CellCoord[] = fromCoords([
    [1, 0], [4, 0],
    [0, 1],
    [0, 2], [4, 2],
    [0, 3], [1, 3], [2, 3], [3, 3],
]);

export const BLINKER_PATTERN: readonly CellCoord[] = fromCoords([
    [0, 0], [1, 0], [2, 0],
]);

export const TOAD_PATTERN: readonly CellCoord[] = fromCoords([
    [1, 0], [2, 0], [3, 0],
    [0, 1], [1, 1], [2, 1],
]);

export const BEACON_PATTERN: readonly CellCoord[] = fromCoords([
    [0, 0], [1, 0],
    [0, 1], [1, 1],
    [2, 2], [3, 2],
    [2, 3], [3, 3],
]);

export const PULSAR_PATTERN: readonly CellCoord[] = fromCoords([
    [2, 0], [3, 0], [4, 0], [8, 0], [9, 0], [10, 0],
    [0, 2], [5, 2], [7, 2], [12, 2],
    [0, 3], [5, 3], [7, 3], [12, 3],
    [0, 4], [5, 4], [7, 4], [12, 4],
    [2, 5], [3, 5], [4, 5], [8, 5], [9, 5], [10, 5],
    [2, 7], [3, 7], [4, 7], [8, 7], [9, 7], [10, 7],
    [0, 8], [5, 8], [7, 8], [12, 8],
    [0, 9], [5, 9], [7, 9], [12, 9],
    [0, 10], [5, 10], [7, 10], [12, 10],
    [2, 12], [3, 12], [4, 12], [8, 12], [9, 12], [10, 12],
]);

export const R_PENTOMINO_PATTERN: readonly CellCoord[] = fromCoords([
    [1, 0], [2, 0],
    [0, 1], [1, 1],
    [1, 2],
]);

export const ACORN_PATTERN: readonly CellCoord[] = fromCoords([
    [1, 0],
    [3, 1],
    [0, 2], [1, 2], [4, 2], [5, 2], [6, 2],
]);

export const GOSPER_GLIDER_GUN_PATTERN: readonly CellCoord[] = fromCoords([
    [24, 0],
    [22, 1], [24, 1],
    [12, 2], [13, 2], [20, 2], [21, 2], [34, 2], [35, 2],
    [11, 3], [15, 3], [20, 3], [21, 3], [34, 3], [35, 3],
    [0, 4], [1, 4], [10, 4], [16, 4], [20, 4], [21, 4],
    [0, 5], [1, 5], [10, 5], [14, 5], [16, 5], [17, 5], [22, 5], [24, 5],
    [10, 6], [16, 6], [24, 6],
    [11, 7], [15, 7],
    [12, 8], [13, 8],
]);

export const PATTERNS: Record<PatternId, PatternDefinition> = {
    glider: { id: "glider", cells: GLIDER_PATTERN },
    lwss: { id: "lwss", cells: LWSS_PATTERN },
    blinker: { id: "blinker", cells: BLINKER_PATTERN },
    toad: { id: "toad", cells: TOAD_PATTERN },
    beacon: { id: "beacon", cells: BEACON_PATTERN },
    pulsar: { id: "pulsar", cells: PULSAR_PATTERN },
    rPentomino: { id: "rPentomino", cells: R_PENTOMINO_PATTERN },
    acorn: { id: "acorn", cells: ACORN_PATTERN },
    gosperGliderGun: { id: "gosperGliderGun", cells: GOSPER_GLIDER_GUN_PATTERN },
};

export const PATTERN_IDS: readonly PatternId[] = [
    "glider",
    "lwss",
    "blinker",
    "toad",
    "beacon",
    "pulsar",
    "rPentomino",
    "acorn",
    "gosperGliderGun",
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

export function stampPatternCentered(
    aliveCells: Set<string>,
    pattern: readonly CellCoord[],
    center: CellCoord,
): Set<string> {
    if (pattern.length === 0) return aliveCells;

    let maxX = 0;
    let maxY = 0;
    for (const cell of pattern) {
        if (cell.x > maxX) maxX = cell.x;
        if (cell.y > maxY) maxY = cell.y;
    }

    return stampPattern(aliveCells, pattern, {
        x: center.x - Math.floor(maxX / 2),
        y: center.y - Math.floor(maxY / 2),
    });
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