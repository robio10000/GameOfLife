import { useEffect, useState, type RefObject } from "react";

export interface ElementSize {
  readonly width: number;
  readonly height: number;
}

export function normalizeElementSize(
  width: number,
  height: number,
): ElementSize | null {
  if (!Number.isFinite(width) || !Number.isFinite(height)) return null;
  const roundedWidth = Math.round(width);
  const roundedHeight = Math.round(height);
  if (roundedWidth <= 0 || roundedHeight <= 0) return null;
  return { width: roundedWidth, height: roundedHeight };
}

export function useElementSize(
  ref: RefObject<HTMLElement | null>,
  fallback: ElementSize,
): ElementSize {
  const [size, setSize] = useState<ElementSize>(fallback);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const updateSize = (width: number, height: number) => {
      const normalized = normalizeElementSize(width, height);
      if (!normalized) return;

      setSize((prev) =>
        prev.width === normalized.width && prev.height === normalized.height
          ? prev
          : normalized,
      );
    };

    const rect = element.getBoundingClientRect();
    updateSize(rect.width, rect.height);

    if (typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      updateSize(entry.contentRect.width, entry.contentRect.height);
    });

    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);

  return size;
}
