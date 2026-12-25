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
});
