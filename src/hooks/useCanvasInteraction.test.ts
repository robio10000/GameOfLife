import { describe, expect, it } from "vitest";
import {
  computePinchGeometry,
  getCanvasScale,
  isMousePanGesture,
  resolveCanvasCursor,
  TOUCH_PAN_THRESHOLD_PX,
  transitionTapCandidateOnMove,
} from "./useCanvasInteraction";

describe("useCanvasInteraction helpers", () => {
  it("computes logical-to-CSS canvas scale and guards against zero dimensions", () => {
    expect(getCanvasScale({ width: 450, height: 280 }, 900, 560)).toEqual({
      scaleX: 2,
      scaleY: 2,
    });
    expect(getCanvasScale({ width: 0, height: 0 }, 900, 560)).toEqual({
      scaleX: 1,
      scaleY: 1,
    });
  });

  it("computes distance and midpoint for pinch gestures", () => {
    const geometry = computePinchGeometry(
      { clientX: 10, clientY: 20 },
      { clientX: 13, clientY: 24 },
    );
    expect(geometry).toEqual({
      dist: 5,
      centerX: 11.5,
      centerY: 22,
    });
  });

  it("identifies mouse pan gestures (middle, right, Shift+left) and excludes touch", () => {
    expect(
      isMousePanGesture({ pointerType: "mouse", button: 1, shiftKey: false }),
    ).toBe(true);
    expect(
      isMousePanGesture({ pointerType: "mouse", button: 2, shiftKey: false }),
    ).toBe(true);
    expect(
      isMousePanGesture({ pointerType: "mouse", button: 0, shiftKey: true }),
    ).toBe(true);
    expect(
      isMousePanGesture({ pointerType: "mouse", button: 0, shiftKey: false }),
    ).toBe(false);
    expect(
      isMousePanGesture({ pointerType: "touch", button: 0, shiftKey: true }),
    ).toBe(false);
  });

  it("keeps tapCandidate within threshold and promotes to pan beyond threshold", () => {
    const initial = { mode: "tapCandidate", startX: 100, startY: 100 } as const;

    expect(
      transitionTapCandidateOnMove(initial, 100 + TOUCH_PAN_THRESHOLD_PX, 100),
    ).toBe(initial);

    expect(
      transitionTapCandidateOnMove(
        initial,
        100 + TOUCH_PAN_THRESHOLD_PX + 1,
        100,
      ),
    ).toEqual({
      mode: "pan",
      lastX: 100 + TOUCH_PAN_THRESHOLD_PX + 1,
      lastY: 100,
    });
  });

  it("resolves canvas cursor based on panning and Shift modifier state", () => {
    expect(resolveCanvasCursor(false, false)).toBe("crosshair");
    expect(resolveCanvasCursor(false, true)).toBe("grab");
    expect(resolveCanvasCursor(true, false)).toBe("grabbing");
    expect(resolveCanvasCursor(true, true)).toBe("grabbing");
  });
});
