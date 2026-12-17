export interface CellCoord {
    x: number;
    y: number;
}

export interface ViewportState {
    offsetX: number; // World-X upper left
    offsetY: number; // World-Y upper left
    cellSize: number; // Pixels per cell (zoom)
}

export function cellKey(x: number, y: number): string {
    return `${x},${y}`;
}

export function parseCellKey(key: string): CellCoord {
    const [xStr, yStr] = key.split(",");
    return { x: Number(xStr), y: Number(yStr) };
}

export function stepInfiniteGrid(aliveCells: Set<string>): Set<string> {
    const neighborCounts = new Map<string, number>();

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

    const nextAlive = new Set<string>();

    for (const [key, count] of neighborCounts.entries()) {
        const isAlive = aliveCells.has(key);
        if (count === 3 || (isAlive && count === 2)) {
            nextAlive.add(key);
        }
    }

    return nextAlive;
}