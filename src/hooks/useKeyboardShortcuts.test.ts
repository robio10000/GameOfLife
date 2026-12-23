import { describe, expect, it } from "vitest";
import {
  resolveShortcutCommand,
  type ShortcutKeyEventLike,
} from "./useKeyboardShortcuts";

function createKeyEvent(
  overrides: Partial<ShortcutKeyEventLike>,
): ShortcutKeyEventLike {
  return {
    code: "",
    key: "",
    metaKey: false,
    ctrlKey: false,
    altKey: false,
    ...overrides,
  };
}

describe("resolveShortcutCommand", () => {
  it("maps Space, N/ArrowRight, C, and R to simulation commands", () => {
    expect(
      resolveShortcutCommand(createKeyEvent({ code: "Space" }), false),
    ).toBe("toggleRunning");
    expect(resolveShortcutCommand(createKeyEvent({ key: "n" }), false)).toBe(
      "step",
    );
    expect(resolveShortcutCommand(createKeyEvent({ key: "N" }), false)).toBe(
      "step",
    );
    expect(
      resolveShortcutCommand(createKeyEvent({ key: "ArrowRight" }), false),
    ).toBe("step");
    expect(resolveShortcutCommand(createKeyEvent({ key: "c" }), false)).toBe(
      "clear",
    );
    expect(resolveShortcutCommand(createKeyEvent({ key: "R" }), false)).toBe(
      "randomize",
    );
  });

  it("ignores step shortcuts while the simulation is running", () => {
    expect(
      resolveShortcutCommand(createKeyEvent({ key: "n" }), true),
    ).toBeNull();
    expect(
      resolveShortcutCommand(createKeyEvent({ key: "ArrowRight" }), true),
    ).toBeNull();
  });

  it("ignores events with modifier keys pressed", () => {
    expect(
      resolveShortcutCommand(
        createKeyEvent({ key: "r", ctrlKey: true }),
        false,
      ),
    ).toBeNull();
    expect(
      resolveShortcutCommand(
        createKeyEvent({ key: "c", metaKey: true }),
        false,
      ),
    ).toBeNull();
    expect(
      resolveShortcutCommand(
        createKeyEvent({ code: "Space", altKey: true }),
        false,
      ),
    ).toBeNull();
  });
});
