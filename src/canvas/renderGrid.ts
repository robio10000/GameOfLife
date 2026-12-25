import { unpackCellX, unpackCellY, type CellKey } from "../game/infiniteGrid";
import type { ViewportState } from "../game/viewport";

export interface RenderGridTheme {
  readonly background: string;
  readonly gridLine: string;
  readonly aliveCell: string;
}

export const DEFAULT_GRID_THEME: RenderGridTheme = {
  background: "#0f172a",
  gridLine: "#1e293b",
  aliveCell: "#22c55e",
};

function normalizeThemeColor(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

export function resolveCanvasTheme(
  element: Element | null,
  overrideTheme?: Partial<RenderGridTheme>,
): RenderGridTheme {
  const computed =
    element &&
    typeof window !== "undefined" &&
    typeof window.getComputedStyle === "function"
      ? window.getComputedStyle(element)
      : null;

  const readCssVar = (name: string): string | undefined =>
    normalizeThemeColor(computed?.getPropertyValue(name));

  return {
    background:
      normalizeThemeColor(overrideTheme?.background) ??
      readCssVar("--gol-canvas-bg") ??
      DEFAULT_GRID_THEME.background,
    gridLine:
      normalizeThemeColor(overrideTheme?.gridLine) ??
      readCssVar("--gol-canvas-grid") ??
      DEFAULT_GRID_THEME.gridLine,
    aliveCell:
      normalizeThemeColor(overrideTheme?.aliveCell) ??
      readCssVar("--gol-canvas-cell") ??
      readCssVar("--gol-accent") ??
      DEFAULT_GRID_THEME.aliveCell,
  };
}

export const GRID_LINE_MIN_CELL_SIZE = 8;
export const CELL_GAP_MIN_CELL_SIZE = 6;

export interface GridRenderContext {
  fillStyle: string | CanvasGradient | CanvasPattern;
  strokeStyle: string | CanvasGradient | CanvasPattern;
  lineWidth: number;
  clearRect(x: number, y: number, w: number, h: number): void;
  fillRect(x: number, y: number, w: number, h: number): void;
  beginPath(): void;
  moveTo(x: number, y: number): void;
  lineTo(x: number, y: number): void;
  stroke(): void;
}

export interface RenderGridParams {
  readonly ctx: GridRenderContext;
  readonly width: number;
  readonly height: number;
  readonly viewport: ViewportState;
  readonly aliveCells: ReadonlySet<CellKey>;
  readonly theme?: RenderGridTheme;
}

export interface CanvasBufferTarget {
  width: number;
  height: number;
  getContext(contextId: "2d"): {
    setTransform(
      a: number,
      b: number,
      c: number,
      d: number,
      e: number,
      f: number,
    ): void;
  } | null;
}

export function syncCanvasBackingBuffer(
  canvas: CanvasBufferTarget,
  width: number,
  height: number,
  dpr: number,
): boolean {
  const safeDpr = dpr > 0 ? dpr : 1;
  const targetWidth = Math.max(1, Math.round(width * safeDpr));
  const targetHeight = Math.max(1, Math.round(height * safeDpr));

  const resized =
    canvas.width !== targetWidth || canvas.height !== targetHeight;

  if (resized) {
    canvas.width = targetWidth;
    canvas.height = targetHeight;
  }

  const ctx = canvas.getContext("2d");
  ctx?.setTransform(safeDpr, 0, 0, safeDpr, 0, 0);

  return resized;
}

export function renderGrid({
  ctx,
  width,
  height,
  viewport,
  aliveCells,
  theme = DEFAULT_GRID_THEME,
}: RenderGridParams): void {
  ctx.clearRect(0, 0, width, height);

  ctx.fillStyle = theme.background;
  ctx.fillRect(0, 0, width, height);

  const { offsetX, offsetY, cellSize } = viewport;

  if (cellSize >= GRID_LINE_MIN_CELL_SIZE) {
    ctx.strokeStyle = theme.gridLine;
    ctx.lineWidth = 1;

    const startWorldX = Math.floor(offsetX);
    const endWorldX = Math.ceil(offsetX + width / cellSize);
    const startWorldY = Math.floor(offsetY);
    const endWorldY = Math.ceil(offsetY + height / cellSize);

    ctx.beginPath();
    for (let wx = startWorldX; wx <= endWorldX; wx++) {
      const px = (wx - offsetX) * cellSize;
      const snappedX = Math.round(px) + 0.5;
      ctx.moveTo(snappedX, 0);
      ctx.lineTo(snappedX, height);
    }
    for (let wy = startWorldY; wy <= endWorldY; wy++) {
      const py = (wy - offsetY) * cellSize;
      const snappedY = Math.round(py) + 0.5;
      ctx.moveTo(0, snappedY);
      ctx.lineTo(width, snappedY);
    }
    ctx.stroke();
  }

  ctx.fillStyle = theme.aliveCell;
  const gap = cellSize >= CELL_GAP_MIN_CELL_SIZE ? 1 : 0;
  const drawSize = Math.max(1, cellSize - gap);

  const minWorldX = Math.ceil(offsetX - drawSize / cellSize);
  const maxWorldX = Math.floor(offsetX + width / cellSize);
  const minWorldY = Math.ceil(offsetY - drawSize / cellSize);
  const maxWorldY = Math.floor(offsetY + height / cellSize);

  for (const key of aliveCells) {
    const wx = unpackCellX(key);
    if (wx < minWorldX || wx > maxWorldX) continue;

    const wy = unpackCellY(key);
    if (wy < minWorldY || wy > maxWorldY) continue;

    const px = (wx - offsetX) * cellSize;
    const py = (wy - offsetY) * cellSize;
    ctx.fillRect(px, py, drawSize, drawSize);
  }
}
