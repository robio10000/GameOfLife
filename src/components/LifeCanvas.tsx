import type React from "react";
import { useEffect, useRef, type Dispatch, type SetStateAction } from "react";
import { renderGrid, syncCanvasBackingBuffer } from "../canvas/renderGrid";
import type { CellKey } from "../game/infiniteGrid";
import type { ViewportState } from "../game/viewport";
import { useCanvasInteraction } from "../hooks/useCanvasInteraction";
import styles from "./GameOfLife.module.css";

export interface LifeCanvasProps {
  readonly width: number;
  readonly height: number;
  readonly viewport: ViewportState;
  readonly aliveCells: ReadonlySet<CellKey>;
  readonly setViewport: Dispatch<SetStateAction<ViewportState>>;
  readonly setCell: (key: CellKey, alive: boolean) => void;
  readonly toggleCell: (key: CellKey) => void;
}

export const LifeCanvas: React.FC<LifeCanvasProps> = ({
  width,
  height,
  viewport,
  aliveCells,
  setViewport,
  setCell,
  toggleCell,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const canvasHandlers = useCanvasInteraction({
    canvasRef,
    width,
    height,
    viewport,
    aliveCells,
    setViewport,
    setCell,
    toggleCell,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    syncCanvasBackingBuffer(
      canvas,
      width,
      height,
      window.devicePixelRatio || 1,
    );
  }, [width, height]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    renderGrid({ ctx, width, height, viewport, aliveCells });
  }, [aliveCells, viewport, width, height]);

  return (
    <canvas ref={canvasRef} {...canvasHandlers} className={styles.canvas} />
  );
};
