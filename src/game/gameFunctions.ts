import type {CellCoord, ViewportState} from "./infiniteGrid.ts";

export function screenToWorld(
    clientX: number,
    clientY: number,
    rect: DOMRect,
    viewport: ViewportState,
    logicalWidth = rect.width,
    logicalHeight = rect.height,
): CellCoord {
    const scaleX = rect.width > 0 ? logicalWidth / rect.width : 1;
    const scaleY = rect.height > 0 ? logicalHeight / rect.height : 1;
    const localX = (clientX - rect.left) * scaleX;
    const localY = (clientY - rect.top) * scaleY;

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
