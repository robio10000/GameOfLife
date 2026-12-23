import { useEffect, useRef, type RefObject } from "react";

export type KeyboardShortcutsMode = "focused" | "global" | "disabled";

export type ShortcutCommand = "toggleRunning" | "step" | "clear" | "randomize";

export interface ShortcutKeyEventLike {
  readonly code: string;
  readonly key: string;
  readonly metaKey: boolean;
  readonly ctrlKey: boolean;
  readonly altKey: boolean;
}

export function resolveShortcutCommand(
  event: ShortcutKeyEventLike,
  isRunning: boolean,
): ShortcutCommand | null {
  if (event.metaKey || event.ctrlKey || event.altKey) return null;

  if (event.code === "Space") return "toggleRunning";
  if (event.key === "ArrowRight" || event.key === "n" || event.key === "N") {
    return isRunning ? null : "step";
  }
  if (event.key === "c" || event.key === "C") return "clear";
  if (event.key === "r" || event.key === "R") return "randomize";

  return null;
}

export interface UseKeyboardShortcutsOptions {
  readonly mode: KeyboardShortcutsMode;
  readonly containerRef: RefObject<HTMLElement | null>;
  readonly isRunning: boolean;
  readonly onToggleRunning: () => void;
  readonly onStep: () => void;
  readonly onClear: () => void;
  readonly onRandomize: () => void;
}

export function useKeyboardShortcuts({
  mode,
  containerRef,
  isRunning,
  onToggleRunning,
  onStep,
  onClear,
  onRandomize,
}: UseKeyboardShortcutsOptions): void {
  const actionsRef = useRef({
    isRunning,
    onToggleRunning,
    onStep,
    onClear,
    onRandomize,
  });

  useEffect(() => {
    actionsRef.current = {
      isRunning,
      onToggleRunning,
      onStep,
      onClear,
      onRandomize,
    };
  }, [isRunning, onToggleRunning, onStep, onClear, onRandomize]);

  useEffect(() => {
    if (mode === "disabled") return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (mode === "focused") {
        const container = containerRef.current;
        const activeElement = document.activeElement;
        if (
          !container ||
          !activeElement ||
          !container.contains(activeElement)
        ) {
          return;
        }
      }

      const target = event.target;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLSelectElement ||
        target instanceof HTMLTextAreaElement ||
        (target instanceof HTMLButtonElement && event.code === "Space")
      ) {
        return;
      }

      const actions = actionsRef.current;
      const command = resolveShortcutCommand(event, actions.isRunning);
      if (!command) return;

      event.preventDefault();
      switch (command) {
        case "toggleRunning":
          actions.onToggleRunning();
          break;
        case "step":
          actions.onStep();
          break;
        case "clear":
          actions.onClear();
          break;
        case "randomize":
          actions.onRandomize();
          break;
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mode, containerRef]);
}
