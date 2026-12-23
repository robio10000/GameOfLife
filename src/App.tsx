import { useEffect, useState } from "react";
import { GameOfLife } from "./components/GameOfLife";
import { APP_TRANSLATIONS, type Locale } from "./i18n/translations";
import "./App.css";

type LegalSection = "imprint" | "privacy";

function App() {
  const [locale, setLocale] = useState<Locale>("de");
  const [openLegalSection, setOpenLegalSection] = useState<LegalSection | null>(
    null,
  );
  const t = APP_TRANSLATIONS[locale];

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = t.documentTitle;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute("content", t.metaDescription);
    }
  }, [locale, t.documentTitle, t.metaDescription]);

  const toggleLegalSection = (section: LegalSection) => {
    setOpenLegalSection((prev) => (prev === section ? null : section));
  };

  return (
    <main className="appMain">
      <header className="appHeader">
        <h1 className="appTitle">{t.title}</h1>
        <p className="appSubtitle">{t.subtitle}</p>
        <p className="appRules">{t.rules}</p>
      </header>

      <GameOfLife
        locale={locale}
        onLocaleChange={setLocale}
        keyboardShortcuts="global"
      />

      <footer className="appFooter">
        <nav aria-label={t.footerNavLabel} className="appFooterNav">
          <button
            type="button"
            className="appFooterLink"
            aria-expanded={openLegalSection === "imprint"}
            onClick={() => toggleLegalSection("imprint")}
          >
            {t.imprint}
          </button>
          <span className="appFooterDivider" aria-hidden="true">
            ·
          </span>
          <button
            type="button"
            className="appFooterLink"
            aria-expanded={openLegalSection === "privacy"}
            onClick={() => toggleLegalSection("privacy")}
          >
            {t.privacy}
          </button>
        </nav>

        {openLegalSection !== null && (
          <section className="appLegalNotice" aria-live="polite">
            <p className="appLegalText">
              {openLegalSection === "imprint"
                ? t.imprintNotice
                : t.privacyNotice}
            </p>
          </section>
        )}
      </footer>
    </main>
  );
}

export default App;
