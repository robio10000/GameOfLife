import type React from "react";
import { SUPPORTED_LOCALES, type Locale } from "../i18n/translations";
import styles from "./GameOfLife.module.css";

export interface LanguageSwitcherProps {
  readonly activeLocale: Locale;
  readonly onLocaleChange: (locale: Locale) => void;
  readonly ariaLabel: string;
}

export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({
  activeLocale,
  onLocaleChange,
  ariaLabel,
}) => {
  return (
    <div className={styles.langSwitch} role="group" aria-label={ariaLabel}>
      {SUPPORTED_LOCALES.map((loc) => {
        const isActive = activeLocale === loc.code;
        return (
          <button
            key={loc.code}
            type="button"
            onClick={() => onLocaleChange(loc.code)}
            aria-pressed={isActive}
            title={loc.name}
            className={`${styles.langBtn} ${isActive ? styles.langBtnActive : ""}`}
          >
            {loc.label}
          </button>
        );
      })}
    </div>
  );
};
