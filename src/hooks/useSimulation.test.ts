import { describe, expect, it } from "vitest";
import { cellKey, type CellKey } from "../game/infiniteGrid";
import { GLIDER_PATTERN } from "../game/patterns";
import {
  clampFps,
  createInitialSimulationState,
  DEFAULT_FPS,
  MAX_FPS,
  MIN_FPS,
  simulationReducer,
} from "./useSimulation";

describe("clampFps", () => {
  it("clamps FPS within [MIN_FPS, MAX_FPS] and rounds decimals", () => {
    expect(clampFps(0)).toBe(MIN_FPS);
    expect(clampFps(-10)).toBe(MIN_FPS);
    expect(clampFps(120)).toBe(MAX_FPS);
    expect(clampFps(12.6)).toBe(13);
    expect(clampFps(Number.NaN)).toBe(DEFAULT_FPS);
    expect(clampFps(Number.POSITIVE_INFINITY)).toBe(DEFAULT_FPS);
    expect(clampFps(Number.NEGATIVE_INFINITY)).toBe(DEFAULT_FPS);
  });
});

describe("simulationReducer", () => {
  it("creates initial state with glider, generation 0, paused, and clamped FPS", () => {
    const state = createInitialSimulationState(20);
    expect(state.generation).toBe(0);
    expect(state.isRunning).toBe(false);
    expect(state.fps).toBe(20);
    expect(state.cells.size).toBe(GLIDER_PATTERN.length);
  });

  it("handles start, pause, and toggleRunning without unnecessary object churn", () => {
    const initial = createInitialSimulationState();
    expect(simulationReducer(initial, { type: "pause" })).toBe(initial);

    const running = simulationReducer(initial, { type: "start" });
    expect(running.isRunning).toBe(true);
    expect(simulationReducer(running, { type: "start" })).toBe(running);

    const paused = simulationReducer(running, { type: "toggleRunning" });
    expect(paused.isRunning).toBe(false);

    const resumed = simulationReducer(paused, { type: "toggleRunning" });
    expect(resumed.isRunning).toBe(true);
  });

  it("updates and clamps fps, returning same reference when unchanged", () => {
    const initial = createInitialSimulationState(12);
    expect(simulationReducer(initial, { type: "setFps", fps: 12 })).toBe(
      initial,
    );

    const updated = simulationReducer(initial, { type: "setFps", fps: 999 });
    expect(updated.fps).toBe(MAX_FPS);
  });

  it("advances generation atomically on single and multi-step without mutating previous cells", () => {
    const blinker = new Set<CellKey>([
      cellKey(-1, 0),
      cellKey(0, 0),
      cellKey(1, 0),
    ]);
    const initial = createInitialSimulationState(12, blinker);

    const afterOne = simulationReducer(initial, { type: "step" });
    expect(afterOne.generation).toBe(1);
    expect(afterOne.cells).toEqual(
      new Set<CellKey>([cellKey(0, -1), cellKey(0, 0), cellKey(0, 1)]),
    );

    expect(initial.cells).toEqual(blinker);
    expect(initial.generation).toBe(0);

    const afterTwo = simulationReducer(initial, { type: "step", count: 2 });
    expect(afterTwo.generation).toBe(2);
    expect(afterTwo.cells).toEqual(blinker);

    // Non-positive or fractional counts clamp to at least 1 integer step
    const clampedStep = simulationReducer(initial, { type: "step", count: 0 });
    expect(clampedStep.generation).toBe(1);
    const flooredStep = simulationReducer(initial, {
      type: "step",
      count: 2.9,
    });
    expect(flooredStep.generation).toBe(2);
  });

  it("sets and removes cells via setCell while preserving reference on no-op", () => {
    const initial = createInitialSimulationState(12, new Set<CellKey>());
    const key = cellKey(3, 4);

    expect(
      simulationReducer(initial, { type: "setCell", key, alive: false }),
    ).toBe(initial);

    const added = simulationReducer(initial, {
      type: "setCell",
      key,
      alive: true,
    });
    expect(added.cells.has(key)).toBe(true);
    expect(initial.cells.has(key)).toBe(false);

    expect(
      simulationReducer(added, { type: "setCell", key, alive: true }),
    ).toBe(added);

    const removed = simulationReducer(added, {
      type: "setCell",
      key,
      alive: false,
    });
    expect(removed.cells.has(key)).toBe(false);
  });

  it("toggles cells via toggleCell", () => {
    const initial = createInitialSimulationState(12, new Set<CellKey>());
    const key = cellKey(1, -2);

    const on = simulationReducer(initial, { type: "toggleCell", key });
    expect(on.cells.has(key)).toBe(true);

    const off = simulationReducer(on, { type: "toggleCell", key });
    expect(off.cells.has(key)).toBe(false);
  });

  it("inserts patterns centered at the given coordinate and ignores empty patterns", () => {
    const initial = createInitialSimulationState(12, new Set<CellKey>());

    expect(
      simulationReducer(initial, {
        type: "insertPattern",
        pattern: [],
        center: { x: 0, y: 0 },
      }),
    ).toBe(initial);

    const stamped = simulationReducer(initial, {
      type: "insertPattern",
      pattern: GLIDER_PATTERN,
      center: { x: 10, y: 10 },
    });
    expect(stamped.cells.size).toBe(GLIDER_PATTERN.length);
    expect(initial.cells.size).toBe(0);

    // Inserting into a non-empty grid merges cells and preserves generation
    const stepped = simulationReducer(stamped, { type: "step" });
    const merged = simulationReducer(stepped, {
      type: "insertPattern",
      pattern: GLIDER_PATTERN,
      center: { x: -20, y: -20 },
    });
    expect(merged.generation).toBe(1);
    expect(merged.cells.size).toBe(GLIDER_PATTERN.length * 2);
    expect(stepped.cells.size).toBe(GLIDER_PATTERN.length);
  });

  it("randomizes a region, pauses the simulation, and resets generation to 0", () => {
    const runningState = simulationReducer(
      simulationReducer(createInitialSimulationState(), { type: "start" }),
      { type: "step", count: 3 },
    );

    const randomized = simulationReducer(runningState, {
      type: "randomize",
      options: {
        center: { x: 0, y: 0 },
        halfWidth: 2,
        halfHeight: 2,
        aliveProbability: 1,
      },
    });

    expect(randomized.isRunning).toBe(false);
    expect(randomized.generation).toBe(0);
    expect(randomized.cells.size).toBe(25);
  });

  it("clears all cells, pauses the simulation, and resets generation to 0", () => {
    const runningState = simulationReducer(
      simulationReducer(createInitialSimulationState(), { type: "start" }),
      { type: "step", count: 2 },
    );

    const cleared = simulationReducer(runningState, { type: "clear" });
    expect(cleared.isRunning).toBe(false);
    expect(cleared.generation).toBe(0);
    expect(cleared.cells.size).toBe(0);
  });

  it("refuses to start or step when the grid is empty", () => {
    const empty = createInitialSimulationState(12, new Set<CellKey>());

    expect(simulationReducer(empty, { type: "start" })).toBe(empty);
    expect(simulationReducer(empty, { type: "toggleRunning" })).toBe(empty);
    expect(simulationReducer(empty, { type: "step" })).toBe(empty);
    expect(simulationReducer(empty, { type: "step", count: 3 })).toBe(empty);
  });

  it("auto-pauses and stops stepping when all cells die out during step", () => {
    const singleCell = createInitialSimulationState(
      12,
      new Set<CellKey>([cellKey(0, 0)]),
    );
    const running = simulationReducer(singleCell, { type: "start" });
    expect(running.isRunning).toBe(true);

    // Multi-step should stop after the 1st generation when population hits 0
    const extinct = simulationReducer(running, { type: "step", count: 5 });
    expect(extinct.cells.size).toBe(0);
    expect(extinct.generation).toBe(1);
    expect(extinct.isRunning).toBe(false);
  });
});
