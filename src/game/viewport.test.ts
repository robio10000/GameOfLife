import { describe, expect, it } from "vitest";
import {
  createCenteredViewport,
  DEFAULT_CELL_SIZE,
  getViewportCenter,
  MAX_CELL_SIZE,
  MIN_CELL_SIZE,
  panViewport,
  resizeViewport,
  screenToWorld,
  worldToScreen,
  zoomViewportAt,
  type ViewportState,
} from "./viewport";

function createRect(width: number, height: number, left = 0, top = 0): DOMRect {
  return {
    left,
    top,
    right: left + width,
    bottom: top + height,
    width,
    height,
    x: left,
    y: top,
    toJSON: () => ({}),
  };
}

describe("viewport", () => {
  const viewport: ViewportState = {
    offsetX: -10,
    offsetY: -5,
    cellSize: 20,
  };

  it("creates a centered viewport around the world origin", () => {
    const centered = createCenteredViewport(900, 560);
    expect(centered.cellSize).toBe(DEFAULT_CELL_SIZE);
    expect(getViewportCenter(centered, 900, 560)).toEqual({ x: 0, y: 0 });
  });

  it("converts world coordinates to screen pixels", () => {
    expect(worldToScreen(0, 0, viewport)).toEqual({ px: 200, py: 100 });
    expect(worldToScreen(-10, -5, viewport)).toEqual({ px: 0, py: 0 });
  });

  it("converts screen coordinates to world cells at 1:1 scale", () => {
    const rect = createRect(900, 560, 100, 50);
    // localX = 205 -> 205 / 20 = 10.25 -> -10 + 10.25 = 0.25 -> floor = 0
    // localY = 105 -> 105 / 20 = 5.25 -> -5 + 5.25 = 0.25 -> floor = 0
    expect(screenToWorld(305, 155, rect, viewport, 900, 560)).toEqual({
      x: 0,
      y: 0,
    });
  });

  it("scales CSS coordinates when canvas is rendered smaller than logical size", () => {
    const rect = createRect(450, 280, 0, 0);
    expect(screenToWorld(102.5, 52.5, rect, viewport, 900, 560)).toEqual({
      x: 0,
      y: 0,
    });
  });

  it("handles negative world coordinates with floor semantics in screenToWorld", () => {
    const rect = createRect(400, 200, 0, 0);
    // localX = 199 -> 199 / 20 = 9.95 -> -10 + 9.95 = -0.05 -> floor = -1
    // localY = 99 -> 99 / 20 = 4.95 -> -5 + 4.95 = -0.05 -> floor = -1
    expect(screenToWorld(199, 99, rect, viewport, 400, 200)).toEqual({
      x: -1,
      y: -1,
    });
  });

  it("handles zero-sized DOMRect gracefully without NaN", () => {
    const rect = createRect(0, 0, 0, 0);
    const result = screenToWorld(200, 100, rect, viewport, 900, 560);
    expect(Number.isNaN(result.x)).toBe(false);
    expect(Number.isNaN(result.y)).toBe(false);
    expect(result).toEqual({ x: 0, y: 0 });
  });

  it("pans the viewport by logical pixel deltas", () => {
    const panned = panViewport(viewport, 40, -20);
    expect(panned).toEqual({
      offsetX: -12,
      offsetY: -4,
      cellSize: 20,
    });
  });

  it("returns the same viewport reference when panning by zero", () => {
    expect(panViewport(viewport, 0, 0)).toBe(viewport);
  });

  it("zooms while keeping the world point under the anchor invariant", () => {
    const anchorX = 300;
    const anchorY = 180;
    const worldBeforeX = viewport.offsetX + anchorX / viewport.cellSize;
    const worldBeforeY = viewport.offsetY + anchorY / viewport.cellSize;

    const zoomed = zoomViewportAt(viewport, anchorX, anchorY, 1.5);
    expect(zoomed.cellSize).toBe(30);

    const worldAfterX = zoomed.offsetX + anchorX / zoomed.cellSize;
    const worldAfterY = zoomed.offsetY + anchorY / zoomed.cellSize;
    expect(worldAfterX).toBeCloseTo(worldBeforeX, 10);
    expect(worldAfterY).toBeCloseTo(worldBeforeY, 10);

    // Zooming back out preserves the same world point under the anchor
    const zoomedOut = zoomViewportAt(zoomed, anchorX, anchorY, 1 / 1.15);
    const worldAfterOutX = zoomedOut.offsetX + anchorX / zoomedOut.cellSize;
    const worldAfterOutY = zoomedOut.offsetY + anchorY / zoomedOut.cellSize;
    expect(worldAfterOutX).toBeCloseTo(worldBeforeX, 10);
    expect(worldAfterOutY).toBeCloseTo(worldBeforeY, 10);
  });

  it("returns the same viewport reference when zoom factor produces no change", () => {
    expect(zoomViewportAt(viewport, 150, 100, 1)).toBe(viewport);
  });

  it("clamps zoom to MIN_CELL_SIZE and MAX_CELL_SIZE", () => {
    const zoomedOut = zoomViewportAt(viewport, 100, 100, 0.01);
    expect(zoomedOut.cellSize).toBe(MIN_CELL_SIZE);
    expect(zoomViewportAt(zoomedOut, 100, 100, 0.5)).toBe(zoomedOut);

    const zoomedIn = zoomViewportAt(viewport, 100, 100, 10);
    expect(zoomedIn.cellSize).toBe(MAX_CELL_SIZE);
    expect(zoomViewportAt(zoomedIn, 100, 100, 2)).toBe(zoomedIn);
  });

  it("computes the center world coordinate of the viewport", () => {
    expect(getViewportCenter(viewport, 400, 200)).toEqual({ x: 0, y: 0 });
  });

  it("preserves the viewport center when the canvas is resized", () => {
    const resized = resizeViewport(viewport, 400, 200, 800, 500);
    expect(getViewportCenter(resized, 800, 500)).toEqual(
      getViewportCenter(viewport, 400, 200),
    );
    expect(resizeViewport(viewport, 400, 200, 400, 200)).toBe(viewport);
  });
});
