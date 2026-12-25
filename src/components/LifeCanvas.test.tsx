import { render } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { cellKey, type CellKey } from "../game/infiniteGrid";
import type { ViewportState } from "../game/viewport";
import { LifeCanvas } from "./LifeCanvas";

describe("LifeCanvas", () => {
  it("renders only once on initial mount and once per resize", () => {
    const clearRect = vi.fn<() => void>();
    const mockContext = {
      fillStyle: "",
      strokeStyle: "",
      lineWidth: 0,
      setTransform: vi.fn<() => void>(),
      clearRect,
      fillRect: vi.fn<() => void>(),
      beginPath: vi.fn<() => void>(),
      moveTo: vi.fn<() => void>(),
      lineTo: vi.fn<() => void>(),
      stroke: vi.fn<() => void>(),
    };

    const getContextSpy = vi
      .spyOn(HTMLCanvasElement.prototype, "getContext")
      .mockReturnValue(mockContext as unknown as CanvasRenderingContext2D);

    try {
      const containerRef = createRef<HTMLDivElement>();
      const viewport: ViewportState = { offsetX: 0, offsetY: 0, cellSize: 16 };
      const aliveCells = new Set<CellKey>([cellKey(0, 0)]);
      const setViewport = vi.fn<() => void>();
      const setCell = vi.fn<() => void>();
      const toggleCell = vi.fn<() => void>();

      const { rerender } = render(
        <LifeCanvas
          containerRef={containerRef}
          width={400}
          height={300}
          viewport={viewport}
          aliveCells={aliveCells}
          setViewport={setViewport}
          setCell={setCell}
          toggleCell={toggleCell}
          ariaLabel="Game of Life grid"
        />,
      );

      expect(clearRect).toHaveBeenCalledTimes(1);
      expect(clearRect).toHaveBeenLastCalledWith(0, 0, 400, 300);

      clearRect.mockClear();

      rerender(
        <LifeCanvas
          containerRef={containerRef}
          width={800}
          height={600}
          viewport={viewport}
          aliveCells={aliveCells}
          setViewport={setViewport}
          setCell={setCell}
          toggleCell={toggleCell}
          ariaLabel="Game of Life grid"
        />,
      );

      expect(clearRect).toHaveBeenCalledTimes(1);
      expect(clearRect).toHaveBeenLastCalledWith(0, 0, 800, 600);
    } finally {
      getContextSpy.mockRestore();
    }
  });

  it("caches computed canvas theme across cell/viewport updates and re-reads on theme changes", () => {
    const mockContext = {
      fillStyle: "",
      strokeStyle: "",
      lineWidth: 0,
      setTransform: vi.fn<() => void>(),
      clearRect: vi.fn<() => void>(),
      fillRect: vi.fn<() => void>(),
      beginPath: vi.fn<() => void>(),
      moveTo: vi.fn<() => void>(),
      lineTo: vi.fn<() => void>(),
      stroke: vi.fn<() => void>(),
    };

    const getContextSpy = vi
      .spyOn(HTMLCanvasElement.prototype, "getContext")
      .mockReturnValue(mockContext as unknown as CanvasRenderingContext2D);
    const getComputedStyleSpy = vi.spyOn(window, "getComputedStyle");

    try {
      const containerRef = createRef<HTMLDivElement>();
      const setViewport = vi.fn<() => void>();
      const setCell = vi.fn<() => void>();
      const toggleCell = vi.fn<() => void>();

      const { rerender } = render(
        <LifeCanvas
          containerRef={containerRef}
          width={400}
          height={300}
          viewport={{ offsetX: 0, offsetY: 0, cellSize: 16 }}
          aliveCells={new Set<CellKey>([cellKey(0, 0)])}
          setViewport={setViewport}
          setCell={setCell}
          toggleCell={toggleCell}
          ariaLabel="Game of Life grid"
          themeKey="theme-a"
        />,
      );

      expect(getComputedStyleSpy).toHaveBeenCalledTimes(1);

      // Updating aliveCells and viewport (60-FPS tick / pan / zoom) must NOT call getComputedStyle again
      rerender(
        <LifeCanvas
          containerRef={containerRef}
          width={400}
          height={300}
          viewport={{ offsetX: 4, offsetY: -2, cellSize: 20 }}
          aliveCells={new Set<CellKey>([cellKey(1, 1), cellKey(2, 2)])}
          setViewport={setViewport}
          setCell={setCell}
          toggleCell={toggleCell}
          ariaLabel="Game of Life grid"
          themeKey="theme-a"
        />,
      );

      expect(getComputedStyleSpy).toHaveBeenCalledTimes(1);

      // Changing themeKey (e.g. className switch) re-reads computed styles
      rerender(
        <LifeCanvas
          containerRef={containerRef}
          width={400}
          height={300}
          viewport={{ offsetX: 4, offsetY: -2, cellSize: 20 }}
          aliveCells={new Set<CellKey>([cellKey(1, 1), cellKey(2, 2)])}
          setViewport={setViewport}
          setCell={setCell}
          toggleCell={toggleCell}
          ariaLabel="Game of Life grid"
          themeKey="theme-b"
        />,
      );

      expect(getComputedStyleSpy).toHaveBeenCalledTimes(2);
    } finally {
      getComputedStyleSpy.mockRestore();
      getContextSpy.mockRestore();
    }
  });
});
