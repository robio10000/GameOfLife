import type React from "react";
import {
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type RefObject,
  type SetStateAction,
} from "react";
import {
  renderGrid,
  resolveCanvasTheme,
  syncCanvasBackingBuffer,
  type RenderGridTheme,
} from "../canvas/renderGrid";
import type { CellKey } from "../game/infiniteGrid";
import type { ViewportState } from "../game/viewport";
import { useCanvasInteraction } from "../hooks/useCanvasInteraction";
import styles from "./GameOfLife.module.css";

export interface LifeCanvasProps {
  readonly containerRef: RefObject<HTMLDivElement | null>;
  readonly width: number;
  readonly height: number;
  readonly fixedHeight?: number;
  readonly viewport: ViewportState;
  readonly aliveCells: ReadonlySet<CellKey>;
  readonly setViewport: Dispatch<SetStateAction<ViewportState>>;
  readonly setCell: (key: CellKey, alive: boolean) => void;
  readonly toggleCell: (key: CellKey) => void;
  readonly ariaLabel: string;
  readonly ariaDescribedBy?: string;
  readonly theme?: Partial<RenderGridTheme>;
}

export const LifeCanvas: React.FC<LifeCanvasProps> = ({
  containerRef,
  width,
  height,
  fixedHeight,
  viewport,
  aliveCells,
  setViewport,
  setCell,
  toggleCell,
  ariaLabel,
  ariaDescribedBy,
  theme,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [dpr, setDpr] = useState<number>(() =>
    typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1,
  );

  // Re-sync backing buffer when moving between displays with different pixel densities
  useEffect(() => {
    if (
      typeof window === "undefined" ||
      typeof window.matchMedia !== "function"
    )
      return;

    const mediaQuery = window.matchMedia(`(resolution: ${dpr}dppx)`);
    const handleChange = () => {
      setDpr(window.devicePixelRatio || 1);
    };

    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, [dpr]);

  const { handlers: canvasHandlers, cursor } = useCanvasInteraction({
    canvasRef,
    width,
    height,
    viewport,
    aliveCells,
    setViewport,
    setCell,
    toggleCell,
  });

  const renderStateRef = useRef({ viewport, aliveCells, theme });
  useEffect(() => {
    renderStateRef.current = { viewport, aliveCells, theme };
  }, [viewport, aliveCells, theme]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resized = syncCanvasBackingBuffer(canvas, width, height, dpr);
    if (resized) {
      const ctx = canvas.getContext("2d");
      if (ctx) {
        renderGrid({
          ctx,
          width,
          height,
          viewport: renderStateRef.current.viewport,
          aliveCells: renderStateRef.current.aliveCells,
          theme: resolveCanvasTheme(canvas, renderStateRef.current.theme),
        });
      }
    }
  }, [width, height, dpr]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    renderGrid({
      ctx,
      width,
      height,
      viewport,
      aliveCells,
      theme: resolveCanvasTheme(canvas, theme),
    });
  }, [aliveCells, viewport, width, height, theme]);

  const cursorClassName =
    cursor === "grabbing"
      ? styles.canvasGrabbing
      : cursor === "grab"
        ? styles.canvasGrab
        : "";

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label={ariaLabel}
      className={styles.canvasContainer}
      style={
        fixedHeight !== undefined
          ? { height: fixedHeight, aspectRatio: "auto" }
          : undefined
      }
    >
      <canvas
        ref={canvasRef}
        aria-label={ariaLabel}
        aria-describedby={ariaDescribedBy}
        tabIndex={0}
        {...canvasHandlers}
        className={
          cursorClassName
            ? `${styles.canvas} ${cursorClassName}`
            : styles.canvas
        }
      />
    </div>
  );
};
