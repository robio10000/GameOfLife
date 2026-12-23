import {
  useEffect,
  useRef,
  type Dispatch,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
  type SetStateAction,
} from "react";
import { cellKey, type CellKey } from "../game/infiniteGrid";
import {
  panViewport,
  screenToWorld,
  zoomViewportAt,
  type ViewportState,
} from "../game/viewport";

export const TOUCH_PAN_THRESHOLD_PX = 6;
export const WHEEL_ZOOM_IN_FACTOR = 1.15;

export interface PointerPosition {
  readonly clientX: number;
  readonly clientY: number;
}

export type InteractionState =
  | { readonly mode: "idle" }
  | { readonly mode: "pan"; readonly lastX: number; readonly lastY: number }
  | {
      readonly mode: "paint";
      readonly paintAlive: boolean;
      readonly lastPaintKey: CellKey;
    }
  | {
      readonly mode: "tapCandidate";
      readonly startX: number;
      readonly startY: number;
    }
  | {
      readonly mode: "pinch";
      readonly lastDist: number;
      readonly lastCenterX: number;
      readonly lastCenterY: number;
    };

export interface PinchGeometry {
  readonly dist: number;
  readonly centerX: number;
  readonly centerY: number;
}

export function getCanvasScale(
  rect: Pick<DOMRect, "width" | "height">,
  logicalWidth: number,
  logicalHeight: number,
): { readonly scaleX: number; readonly scaleY: number } {
  return {
    scaleX: rect.width > 0 ? logicalWidth / rect.width : 1,
    scaleY: rect.height > 0 ? logicalHeight / rect.height : 1,
  };
}

export function computePinchGeometry(
  first: PointerPosition,
  second: PointerPosition,
): PinchGeometry {
  return {
    dist: Math.hypot(
      second.clientX - first.clientX,
      second.clientY - first.clientY,
    ),
    centerX: (first.clientX + second.clientX) / 2,
    centerY: (first.clientY + second.clientY) / 2,
  };
}

export function isMousePanGesture(event: {
  readonly pointerType: string;
  readonly button: number;
  readonly shiftKey: boolean;
}): boolean {
  return (
    event.pointerType !== "touch" &&
    (event.button === 1 ||
      event.button === 2 ||
      (event.button === 0 && event.shiftKey))
  );
}

export function transitionTapCandidateOnMove(
  state: Extract<InteractionState, { readonly mode: "tapCandidate" }>,
  clientX: number,
  clientY: number,
): InteractionState {
  const distFromStart = Math.hypot(
    clientX - state.startX,
    clientY - state.startY,
  );
  if (distFromStart > TOUCH_PAN_THRESHOLD_PX) {
    return { mode: "pan", lastX: clientX, lastY: clientY };
  }
  return state;
}

export interface UseCanvasInteractionOptions {
  readonly canvasRef: RefObject<HTMLCanvasElement | null>;
  readonly width: number;
  readonly height: number;
  readonly viewport: ViewportState;
  readonly aliveCells: ReadonlySet<CellKey>;
  readonly setViewport: Dispatch<SetStateAction<ViewportState>>;
  readonly setCell: (key: CellKey, alive: boolean) => void;
  readonly toggleCell: (key: CellKey) => void;
}

export interface CanvasInteractionHandlers {
  readonly onPointerDown: (event: ReactPointerEvent<HTMLCanvasElement>) => void;
  readonly onPointerMove: (event: ReactPointerEvent<HTMLCanvasElement>) => void;
  readonly onPointerUp: (event: ReactPointerEvent<HTMLCanvasElement>) => void;
  readonly onPointerCancel: (
    event: ReactPointerEvent<HTMLCanvasElement>,
  ) => void;
  readonly onContextMenu: (event: ReactMouseEvent<HTMLCanvasElement>) => void;
}

export function useCanvasInteraction({
  canvasRef,
  width,
  height,
  viewport,
  aliveCells,
  setViewport,
  setCell,
  toggleCell,
}: UseCanvasInteractionOptions): CanvasInteractionHandlers {
  const activePointersRef = useRef<Map<number, PointerPosition>>(new Map());
  const interactionRef = useRef<InteractionState>({ mode: "idle" });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const { scaleX, scaleY } = getCanvasScale(rect, width, height);
      const localX = (event.clientX - rect.left) * scaleX;
      const localY = (event.clientY - rect.top) * scaleY;

      const zoomFactor =
        event.deltaY < 0 ? WHEEL_ZOOM_IN_FACTOR : 1 / WHEEL_ZOOM_IN_FACTOR;
      setViewport((prev) => zoomViewportAt(prev, localX, localY, zoomFactor));
    };

    canvas.addEventListener("wheel", onWheel, { passive: false });
    return () => canvas.removeEventListener("wheel", onWheel);
  }, [canvasRef, width, height, setViewport]);

  const onPointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    try {
      canvas.setPointerCapture(event.pointerId);
    } catch {
      // Ignore if pointer capture is unavailable
    }

    activePointersRef.current.set(event.pointerId, {
      clientX: event.clientX,
      clientY: event.clientY,
    });

    if (activePointersRef.current.size === 2) {
      const [first, second] = Array.from(activePointersRef.current.values());
      const { dist, centerX, centerY } = computePinchGeometry(first, second);
      interactionRef.current = {
        mode: "pinch",
        lastDist: dist,
        lastCenterX: centerX,
        lastCenterY: centerY,
      };
      return;
    }

    if (activePointersRef.current.size !== 1) return;

    if (isMousePanGesture(event)) {
      event.preventDefault();
      interactionRef.current = {
        mode: "pan",
        lastX: event.clientX,
        lastY: event.clientY,
      };
      return;
    }

    if (event.pointerType !== "touch" && event.button === 0) {
      const rect = canvas.getBoundingClientRect();
      const worldCoord = screenToWorld(
        event.clientX,
        event.clientY,
        rect,
        viewport,
        width,
        height,
      );
      const key = cellKey(worldCoord.x, worldCoord.y);
      const shouldAdd = !aliveCells.has(key);

      interactionRef.current = {
        mode: "paint",
        paintAlive: shouldAdd,
        lastPaintKey: key,
      };
      setCell(key, shouldAdd);
      return;
    }

    if (event.pointerType === "touch") {
      interactionRef.current = {
        mode: "tapCandidate",
        startX: event.clientX,
        startY: event.clientY,
      };
    }
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!activePointersRef.current.has(event.pointerId)) return;

    activePointersRef.current.set(event.pointerId, {
      clientX: event.clientX,
      clientY: event.clientY,
    });

    const state = interactionRef.current;
    if (state.mode === "idle") return;

    if (state.mode === "tapCandidate") {
      interactionRef.current = transitionTapCandidateOnMove(
        state,
        event.clientX,
        event.clientY,
      );
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();

    if (state.mode === "pinch") {
      if (activePointersRef.current.size !== 2) return;
      const [first, second] = Array.from(activePointersRef.current.values());
      const { dist, centerX, centerY } = computePinchGeometry(first, second);

      interactionRef.current = {
        mode: "pinch",
        lastDist: dist,
        lastCenterX: centerX,
        lastCenterY: centerY,
      };

      if (state.lastDist > 0 && dist > 0) {
        const { scaleX, scaleY } = getCanvasScale(rect, width, height);
        const zoomFactor = dist / state.lastDist;
        const localCenterX = (centerX - rect.left) * scaleX;
        const localCenterY = (centerY - rect.top) * scaleY;
        const panDxLogical = (centerX - state.lastCenterX) * scaleX;
        const panDyLogical = (centerY - state.lastCenterY) * scaleY;

        setViewport((prev) =>
          zoomViewportAt(
            panViewport(prev, panDxLogical, panDyLogical),
            localCenterX,
            localCenterY,
            zoomFactor,
          ),
        );
      }
      return;
    }

    if (state.mode === "paint") {
      const worldCoord = screenToWorld(
        event.clientX,
        event.clientY,
        rect,
        viewport,
        width,
        height,
      );
      const key = cellKey(worldCoord.x, worldCoord.y);
      if (key === state.lastPaintKey) return;

      interactionRef.current = {
        ...state,
        lastPaintKey: key,
      };
      setCell(key, state.paintAlive);
      return;
    }

    if (state.mode === "pan") {
      const { scaleX, scaleY } = getCanvasScale(rect, width, height);
      const dxLogical = (event.clientX - state.lastX) * scaleX;
      const dyLogical = (event.clientY - state.lastY) * scaleY;

      interactionRef.current = {
        mode: "pan",
        lastX: event.clientX,
        lastY: event.clientY,
      };
      setViewport((prev) => panViewport(prev, dxLogical, dyLogical));
    }
  };

  const finishPointer = (
    event: ReactPointerEvent<HTMLCanvasElement>,
    isCancel: boolean,
  ) => {
    const canvas = canvasRef.current;
    if (canvas && canvas.hasPointerCapture(event.pointerId)) {
      try {
        canvas.releasePointerCapture(event.pointerId);
      } catch {
        // Ignore if already released
      }
    }

    activePointersRef.current.delete(event.pointerId);
    const state = interactionRef.current;

    if (!isCancel && state.mode === "tapCandidate" && canvas) {
      const rect = canvas.getBoundingClientRect();
      const worldCoord = screenToWorld(
        event.clientX,
        event.clientY,
        rect,
        viewport,
        width,
        height,
      );
      toggleCell(cellKey(worldCoord.x, worldCoord.y));
    }

    if (activePointersRef.current.size === 1) {
      const [remaining] = Array.from(activePointersRef.current.values());
      interactionRef.current = {
        mode: "pan",
        lastX: remaining.clientX,
        lastY: remaining.clientY,
      };
      return;
    }

    if (activePointersRef.current.size === 0) {
      interactionRef.current = { mode: "idle" };
    }
  };

  return {
    onPointerDown,
    onPointerMove,
    onPointerUp: (event) => finishPointer(event, false),
    onPointerCancel: (event) => finishPointer(event, true),
    onContextMenu: (event) => event.preventDefault(),
  };
}
