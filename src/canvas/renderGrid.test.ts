import { describe, expect, it, vi } from "vitest";
import { cellKey, type CellKey } from "../game/infiniteGrid";
import type { ViewportState } from "../game/viewport";
import {
  DEFAULT_GRID_THEME,
  renderGrid,
  resolveCanvasTheme,
  syncCanvasBackingBuffer,
  type CanvasBufferTarget,
  type GridRenderContext,
} from "./renderGrid";

function createMockContext() {
  const fillRectCalls: Array<{
    fillStyle: string | CanvasGradient | CanvasPattern;
    x: number;
    y: number;
    w: number;
    h: number;
  }> = [];

  const ctx: GridRenderContext = {
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 0,
    clearRect: vi.fn<GridRenderContext["clearRect"]>(),
    fillRect: vi.fn<GridRenderContext["fillRect"]>((x, y, w, h) => {
      fillRectCalls.push({ fillStyle: ctx.fillStyle, x, y, w, h });
    }),
    beginPath: vi.fn<GridRenderContext["beginPath"]>(),
    moveTo: vi.fn<GridRenderContext["moveTo"]>(),
    lineTo: vi.fn<GridRenderContext["lineTo"]>(),
    stroke: vi.fn<GridRenderContext["stroke"]>(),
  };

  return { ctx, fillRectCalls };
}

describe("renderGrid", () => {
  const viewport: ViewportState = {
    offsetX: 0,
    offsetY: 0,
    cellSize: 16,
  };

  it("clears the canvas and fills the background", () => {
    const { ctx, fillRectCalls } = createMockContext();

    renderGrid({
      ctx,
      width: 200,
      height: 100,
      viewport,
      aliveCells: new Set<CellKey>(),
    });

    expect(ctx.clearRect).toHaveBeenCalledWith(0, 0, 200, 100);
    expect(fillRectCalls[0]).toEqual({
      fillStyle: DEFAULT_GRID_THEME.background,
      x: 0,
      y: 0,
      w: 200,
      h: 100,
    });
  });

  it("draws grid lines when cellSize is at least 8", () => {
    const { ctx } = createMockContext();

    renderGrid({
      ctx,
      width: 32,
      height: 32,
      viewport: { offsetX: 0, offsetY: 0, cellSize: 16 },
      aliveCells: new Set<CellKey>(),
    });

    expect(ctx.strokeStyle).toBe(DEFAULT_GRID_THEME.gridLine);
    expect(ctx.lineWidth).toBe(1);
    expect(ctx.beginPath).toHaveBeenCalledTimes(1);
    expect(ctx.stroke).toHaveBeenCalledTimes(1);
    // 3 vertical lines (x = 0, 1, 2) + 3 horizontal lines (y = 0, 1, 2)
    expect(ctx.moveTo).toHaveBeenCalledTimes(6);
    expect(ctx.lineTo).toHaveBeenCalledTimes(6);
  });

  it("skips grid lines when cellSize is below 8", () => {
    const { ctx } = createMockContext();

    renderGrid({
      ctx,
      width: 200,
      height: 100,
      viewport: { offsetX: 0, offsetY: 0, cellSize: 6 },
      aliveCells: new Set<CellKey>(),
    });

    expect(ctx.beginPath).not.toHaveBeenCalled();
    expect(ctx.stroke).not.toHaveBeenCalled();
  });

  it("draws visible alive cells with a 1px gap when cellSize >= 6 and culls off-screen cells", () => {
    const { ctx, fillRectCalls } = createMockContext();
    const aliveCells = new Set<CellKey>([
      cellKey(1, 2), // px=16, py=32 -> visible
      cellKey(-5, 0), // px=-80 -> culled
      cellKey(20, 0), // px=320 -> culled (width=100)
    ]);

    renderGrid({
      ctx,
      width: 100,
      height: 100,
      viewport,
      aliveCells,
    });

    // 1 background rect + 1 visible cell rect
    expect(fillRectCalls).toHaveLength(2);
    expect(fillRectCalls[1]).toEqual({
      fillStyle: DEFAULT_GRID_THEME.aliveCell,
      x: 16,
      y: 32,
      w: 15,
      h: 15,
    });
  });

  it("removes the cell gap when cellSize < 6", () => {
    const { ctx, fillRectCalls } = createMockContext();
    const aliveCells = new Set<CellKey>([cellKey(2, 3)]);

    renderGrid({
      ctx,
      width: 100,
      height: 100,
      viewport: { offsetX: 0, offsetY: 0, cellSize: 4 },
      aliveCells,
    });

    expect(fillRectCalls[1]).toEqual({
      fillStyle: DEFAULT_GRID_THEME.aliveCell,
      x: 8,
      y: 12,
      w: 4,
      h: 4,
    });
  });

  it("applies a custom theme when provided", () => {
    const { ctx, fillRectCalls } = createMockContext();
    const customTheme = {
      background: "#111111",
      gridLine: "#222222",
      aliveCell: "#333333",
    };

    renderGrid({
      ctx,
      width: 64,
      height: 64,
      viewport,
      aliveCells: new Set<CellKey>([cellKey(0, 0)]),
      theme: customTheme,
    });

    expect(fillRectCalls[0].fillStyle).toBe("#111111");
    expect(ctx.strokeStyle).toBe("#222222");
    expect(fillRectCalls[1].fillStyle).toBe("#333333");
  });
});

describe("syncCanvasBackingBuffer", () => {
  type SetTransformFn = (
    a: number,
    b: number,
    c: number,
    d: number,
    e: number,
    f: number,
  ) => void;

  it("resizes the backing buffer with DPR and skips reallocation when unchanged", () => {
    const setTransform = vi.fn<SetTransformFn>();
    let widthWrites = 0;
    let heightWrites = 0;
    let internalWidth = 0;
    let internalHeight = 0;

    const canvas: CanvasBufferTarget = {
      get width() {
        return internalWidth;
      },
      set width(value: number) {
        widthWrites++;
        internalWidth = value;
      },
      get height() {
        return internalHeight;
      },
      set height(value: number) {
        heightWrites++;
        internalHeight = value;
      },
      getContext: () => ({ setTransform }),
    };

    const firstResize = syncCanvasBackingBuffer(canvas, 900, 560, 2);
    expect(firstResize).toBe(true);
    expect(canvas.width).toBe(1800);
    expect(canvas.height).toBe(1120);
    expect(setTransform).toHaveBeenCalledWith(2, 0, 0, 2, 0, 0);
    expect(widthWrites).toBe(1);
    expect(heightWrites).toBe(1);

    // Calling again with identical dimensions must not reallocate the buffer
    const secondResize = syncCanvasBackingBuffer(canvas, 900, 560, 2);
    expect(secondResize).toBe(false);
    expect(widthWrites).toBe(1);
    expect(heightWrites).toBe(1);
  });

  it("falls back to DPR 1 when given a non-positive DPR", () => {
    const setTransform = vi.fn<SetTransformFn>();
    const canvas: CanvasBufferTarget = {
      width: 0,
      height: 0,
      getContext: () => ({ setTransform }),
    };

    syncCanvasBackingBuffer(canvas, 400, 300, 0);
    expect(canvas.width).toBe(400);
    expect(canvas.height).toBe(300);
    expect(setTransform).toHaveBeenCalledWith(1, 0, 0, 1, 0, 0);
  });
});

describe("resolveCanvasTheme", () => {
  it("falls back to DEFAULT_GRID_THEME when element is null or has no CSS variables", () => {
    expect(resolveCanvasTheme(null)).toEqual(DEFAULT_GRID_THEME);

    const el = document.createElement("canvas");
    document.body.appendChild(el);
    try {
      expect(resolveCanvasTheme(el)).toEqual(DEFAULT_GRID_THEME);
    } finally {
      el.remove();
    }
  });

  it("reads --gol-canvas-* CSS custom properties from computed styles", () => {
    const el = document.createElement("canvas");
    el.style.setProperty("--gol-canvas-bg", " #101010 ");
    el.style.setProperty("--gol-canvas-grid", "#202020");
    el.style.setProperty("--gol-canvas-cell", "#303030");
    document.body.appendChild(el);

    try {
      expect(resolveCanvasTheme(el)).toEqual({
        background: "#101010",
        gridLine: "#202020",
        aliveCell: "#303030",
      });
    } finally {
      el.remove();
    }
  });

  it("falls back to --gol-accent for aliveCell when --gol-canvas-cell is unset", () => {
    const el = document.createElement("canvas");
    el.style.setProperty("--gol-accent", "#38bdf8");
    document.body.appendChild(el);

    try {
      expect(resolveCanvasTheme(el)).toEqual({
        background: DEFAULT_GRID_THEME.background,
        gridLine: DEFAULT_GRID_THEME.gridLine,
        aliveCell: "#38bdf8",
      });

      el.style.setProperty("--gol-canvas-cell", "#f43f5e");
      expect(resolveCanvasTheme(el).aliveCell).toBe("#f43f5e");
    } finally {
      el.remove();
    }
  });

  it("prioritizes overrideTheme props over CSS custom properties", () => {
    const el = document.createElement("canvas");
    el.style.setProperty("--gol-canvas-bg", "#101010");
    el.style.setProperty("--gol-canvas-grid", "#202020");
    el.style.setProperty("--gol-canvas-cell", "#303030");
    document.body.appendChild(el);

    try {
      expect(
        resolveCanvasTheme(el, {
          aliveCell: "#ff00ff",
          gridLine: "   ",
        }),
      ).toEqual({
        background: "#101010",
        gridLine: "#202020",
        aliveCell: "#ff00ff",
      });
    } finally {
      el.remove();
    }
  });
});
