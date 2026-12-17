import type {CellCoord, ViewportState} from "./infiniteGrid.ts";

export function screenToWorld(
    clientX: number,
    clientY: number,
    rect: DOMRect,
    viewport: ViewportState,
): CellCoord {
    const localX = clientX - rect.left;
    const localY = clientY - rect.top;

    return {
        x: Math.floor(viewport.offsetX + localX / viewport.cellSize),
        y: Math.floor(viewport.offsetY + localY / viewport.cellSize),
    };
}

export function worldToScreen(
    worldX: number,
    worldY: number,
    viewport: ViewportState,
): { px: number; py: number } {
    return {
        px: (worldX - viewport.offsetX) * viewport.cellSize,
        py: (worldY - viewport.offsetY) * viewport.cellSize,
    };
}
