import { useCallback, useEffect, useReducer, useRef } from "react";
import {
  stepInfiniteGrid,
  type CellCoord,
  type CellKey,
} from "../game/infiniteGrid";
import {
  createRandomRegion,
  GLIDER_PATTERN,
  stampPattern,
  stampPatternCentered,
} from "../game/patterns";

export const MIN_FPS = 1;
export const MAX_FPS = 60;
export const DEFAULT_FPS = 12;

const MAX_FRAME_DELTA_MS = 250;
const MAX_STEPS_PER_FRAME = 5;
const DEFAULT_RANDOM_HALF_WIDTH = 25;
const DEFAULT_RANDOM_HALF_HEIGHT = 20;
const DEFAULT_RANDOM_PROBABILITY = 0.25;

export interface SimulationState {
  readonly cells: ReadonlySet<CellKey>;
  readonly generation: number;
  readonly isRunning: boolean;
  readonly fps: number;
}

export interface RandomizeOptions {
  readonly center: CellCoord;
  readonly halfWidth?: number;
  readonly halfHeight?: number;
  readonly aliveProbability?: number;
}

export type SimulationAction =
  | { readonly type: "start" }
  | { readonly type: "pause" }
  | { readonly type: "toggleRunning" }
  | { readonly type: "setFps"; readonly fps: number }
  | { readonly type: "step"; readonly count?: number }
  | { readonly type: "setCell"; readonly key: CellKey; readonly alive: boolean }
  | { readonly type: "toggleCell"; readonly key: CellKey }
  | {
      readonly type: "insertPattern";
      readonly pattern: readonly CellCoord[];
      readonly center: CellCoord;
    }
  | { readonly type: "randomize"; readonly options: RandomizeOptions }
  | { readonly type: "clear" };

export function clampFps(fps: number): number {
  if (!Number.isFinite(fps)) return DEFAULT_FPS;
  return Math.min(MAX_FPS, Math.max(MIN_FPS, Math.round(fps)));
}

export function createInitialSimulationState(
  initialFps = DEFAULT_FPS,
  initialCells: ReadonlySet<CellKey> = stampPattern(
    new Set<CellKey>(),
    GLIDER_PATTERN,
    { x: 0, y: 0 },
  ),
): SimulationState {
  return {
    cells: initialCells,
    generation: 0,
    isRunning: false,
    fps: clampFps(initialFps),
  };
}

export function simulationReducer(
  state: SimulationState,
  action: SimulationAction,
): SimulationState {
  switch (action.type) {
    case "start":
      if (state.isRunning || state.cells.size === 0) return state;
      return { ...state, isRunning: true };

    case "pause":
      return state.isRunning ? { ...state, isRunning: false } : state;

    case "toggleRunning":
      if (!state.isRunning && state.cells.size === 0) return state;
      return { ...state, isRunning: !state.isRunning };

    case "setFps": {
      const nextFps = clampFps(action.fps);
      return nextFps === state.fps ? state : { ...state, fps: nextFps };
    }

    case "step": {
      if (state.cells.size === 0) {
        return state.isRunning ? { ...state, isRunning: false } : state;
      }

      const steps = Math.max(1, Math.floor(action.count ?? 1));
      let nextCells = state.cells;
      let stepsExecuted = 0;

      for (let i = 0; i < steps; i++) {
        nextCells = stepInfiniteGrid(nextCells);
        stepsExecuted++;
        if (nextCells.size === 0) break;
      }

      return {
        ...state,
        cells: nextCells,
        generation: state.generation + stepsExecuted,
        isRunning: nextCells.size === 0 ? false : state.isRunning,
      };
    }

    case "setCell": {
      const hasCell = state.cells.has(action.key);
      if (action.alive === hasCell) return state;

      const nextCells = new Set<CellKey>(state.cells);
      if (action.alive) {
        nextCells.add(action.key);
      } else {
        nextCells.delete(action.key);
      }
      return {
        ...state,
        cells: nextCells,
        isRunning: nextCells.size === 0 ? false : state.isRunning,
      };
    }

    case "toggleCell": {
      const nextCells = new Set<CellKey>(state.cells);
      if (nextCells.has(action.key)) {
        nextCells.delete(action.key);
      } else {
        nextCells.add(action.key);
      }
      return {
        ...state,
        cells: nextCells,
        isRunning: nextCells.size === 0 ? false : state.isRunning,
      };
    }

    case "insertPattern": {
      if (action.pattern.length === 0) return state;
      return {
        ...state,
        cells: stampPatternCentered(state.cells, action.pattern, action.center),
      };
    }

    case "randomize": {
      const {
        center,
        halfWidth = DEFAULT_RANDOM_HALF_WIDTH,
        halfHeight = DEFAULT_RANDOM_HALF_HEIGHT,
        aliveProbability = DEFAULT_RANDOM_PROBABILITY,
      } = action.options;

      return {
        ...state,
        isRunning: false,
        generation: 0,
        cells: createRandomRegion(
          center.x - halfWidth,
          center.x + halfWidth,
          center.y - halfHeight,
          center.y + halfHeight,
          aliveProbability,
        ),
      };
    }

    case "clear":
      return {
        ...state,
        isRunning: false,
        generation: 0,
        cells: new Set<CellKey>(),
      };
  }
}

export interface UseSimulationOptions {
  readonly initialFps?: number;
  readonly initialCells?: ReadonlySet<CellKey>;
}

export interface UseSimulationResult {
  readonly cells: ReadonlySet<CellKey>;
  readonly generation: number;
  readonly isRunning: boolean;
  readonly fps: number;
  readonly start: () => void;
  readonly pause: () => void;
  readonly toggleRunning: () => void;
  readonly step: () => void;
  readonly setCell: (key: CellKey, alive: boolean) => void;
  readonly toggleCell: (key: CellKey) => void;
  readonly insertPattern: (
    pattern: readonly CellCoord[],
    center: CellCoord,
  ) => void;
  readonly randomize: (options: RandomizeOptions) => void;
  readonly clear: () => void;
  readonly setFps: (fps: number) => void;
}

export function useSimulation(
  options: UseSimulationOptions = {},
): UseSimulationResult {
  const [state, dispatch] = useReducer(
    simulationReducer,
    options,
    ({ initialFps, initialCells }) =>
      createInitialSimulationState(initialFps, initialCells),
  );

  const fpsRef = useRef(state.fps);
  useEffect(() => {
    fpsRef.current = state.fps;
  }, [state.fps]);

  useEffect(() => {
    if (!state.isRunning) return;

    let rafId = 0;
    let lastTimestamp: number | null = null;
    let accumulatorMs = 0;

    const tick = (timestamp: number) => {
      if (lastTimestamp === null) {
        lastTimestamp = timestamp;
      } else {
        const deltaMs = Math.min(
          Math.max(0, timestamp - lastTimestamp),
          MAX_FRAME_DELTA_MS,
        );
        lastTimestamp = timestamp;
        accumulatorMs += deltaMs;

        const stepIntervalMs = 1000 / fpsRef.current;
        let steps = 0;
        while (accumulatorMs >= stepIntervalMs && steps < MAX_STEPS_PER_FRAME) {
          accumulatorMs -= stepIntervalMs;
          steps++;
        }

        if (steps === MAX_STEPS_PER_FRAME) {
          accumulatorMs = 0;
        }

        if (steps > 0) {
          dispatch({ type: "step", count: steps });
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [state.isRunning]);

  const start = useCallback(() => dispatch({ type: "start" }), []);
  const pause = useCallback(() => dispatch({ type: "pause" }), []);
  const toggleRunning = useCallback(
    () => dispatch({ type: "toggleRunning" }),
    [],
  );
  const step = useCallback(() => dispatch({ type: "step" }), []);
  const setCell = useCallback(
    (key: CellKey, alive: boolean) => dispatch({ type: "setCell", key, alive }),
    [],
  );
  const toggleCell = useCallback(
    (key: CellKey) => dispatch({ type: "toggleCell", key }),
    [],
  );
  const insertPattern = useCallback(
    (pattern: readonly CellCoord[], center: CellCoord) =>
      dispatch({ type: "insertPattern", pattern, center }),
    [],
  );
  const randomize = useCallback(
    (randomizeOptions: RandomizeOptions) =>
      dispatch({ type: "randomize", options: randomizeOptions }),
    [],
  );
  const clear = useCallback(() => dispatch({ type: "clear" }), []);
  const setFps = useCallback(
    (fps: number) => dispatch({ type: "setFps", fps }),
    [],
  );

  return {
    cells: state.cells,
    generation: state.generation,
    isRunning: state.isRunning,
    fps: state.fps,
    start,
    pause,
    toggleRunning,
    step,
    setCell,
    toggleCell,
    insertPattern,
    randomize,
    clear,
    setFps,
  };
}
