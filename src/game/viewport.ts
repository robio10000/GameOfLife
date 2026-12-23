import type { CellCoord } from "./infiniteGrid";

export const MIN_CELL_SIZE = 4;
export const MAX_CELL_SIZE = 48;
export const DEFAULT_CELL_SIZE = 16;

export interface ViewportState {
  readonly offsetX: number; // World-X upper left
  readonly offsetY: number; // World-Y upper left
  readonly cellSize: number; // Pixels per cell (zoom)
}

export function createCenteredViewport(
  logicalWidth: number,
  logicalHeight: number,
  cellSize = DEFAULT_CELL_SIZE,
): ViewportState {
  return {
    offsetX: -Math.floor(logicalWidth / (2 * cellSize)),
    offsetY: -Math.floor(logicalHeight / (2 * cellSize)),
    cellSize,
  };
}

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

export function panViewport(
  viewport: ViewportState,
  dxLogical: number,
  dyLogical: number,
): ViewportState {
  if (dxLogical === 0 && dyLogical === 0) return viewport;

  return {
    ...viewport,
    offsetX: viewport.offsetX - dxLogical / viewport.cellSize,
    offsetY: viewport.offsetY - dyLogical / viewport.cellSize,
  };
}

export function zoomViewportAt(
  viewport: ViewportState,
  localX: number,
  localY: number,
  zoomFactor: number,
  minCellSize = MIN_CELL_SIZE,
  maxCellSize = MAX_CELL_SIZE,
): ViewportState {
  const nextCellSize = Math.min(
    maxCellSize,
    Math.max(minCellSize, Number((viewport.cellSize * zoomFactor).toFixed(2))),
  );

  if (nextCellSize === viewport.cellSize) return viewport;

  const worldBeforeX = viewport.offsetX + localX / viewport.cellSize;
  const worldBeforeY = viewport.offsetY + localY / viewport.cellSize;

  return {
    cellSize: nextCellSize,
    offsetX: worldBeforeX - localX / nextCellSize,
    offsetY: worldBeforeY - localY / nextCellSize,
  };
}

export function getViewportCenter(
  viewport: ViewportState,
  logicalWidth: number,
  logicalHeight: number,
): CellCoord {
  return {
    x: Math.floor(viewport.offsetX + logicalWidth / (2 * viewport.cellSize)),
    y: Math.floor(viewport.offsetY + logicalHeight / (2 * viewport.cellSize)),
  };
}

export function resizeViewport(
  viewport: ViewportState,
  prevWidth: number,
  prevHeight: number,
  nextWidth: number,
  nextHeight: number,
): ViewportState {
  if (prevWidth === nextWidth && prevHeight === nextHeight) return viewport;

  return {
    ...viewport,
    offsetX:
      viewport.offsetX - (nextWidth - prevWidth) / (2 * viewport.cellSize),
    offsetY:
      viewport.offsetY - (nextHeight - prevHeight) / (2 * viewport.cellSize),
  };
}
