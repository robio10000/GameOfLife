import { useCallback, useState } from "react";
import type { Locale } from "../i18n/translations";

export interface UseControllableLocaleOptions {
  readonly locale?: Locale;
  readonly defaultLocale?: Locale;
  readonly onLocaleChange?: (locale: Locale) => void;
}

export interface UseControllableLocaleResult {
  readonly locale: Locale;
  readonly setLocale: (nextLocale: Locale) => void;
}

export function resolveActiveLocale(
  controlledLocale: Locale | undefined,
  internalLocale: Locale,
): Locale {
  return controlledLocale ?? internalLocale;
}

export function useControllableLocale({
  locale,
  defaultLocale = "de",
  onLocaleChange,
}: UseControllableLocaleOptions = {}): UseControllableLocaleResult {
  const [internalLocale, setInternalLocale] = useState<Locale>(defaultLocale);
  const activeLocale = resolveActiveLocale(locale, internalLocale);
  const isControlled = locale !== undefined;

  const setLocale = useCallback(
    (nextLocale: Locale) => {
      if (!isControlled) {
        setInternalLocale(nextLocale);
      }
      onLocaleChange?.(nextLocale);
    },
    [isControlled, onLocaleChange],
  );

  return {
    locale: activeLocale,
    setLocale,
  };
}
