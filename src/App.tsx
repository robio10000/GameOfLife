import { useEffect, useState } from "react";
import { GameOfLife } from "./components/GameOfLife";
import { APP_TRANSLATIONS, type Locale } from "./i18n/translations";
import "./App.css";

function App() {
  const [locale, setLocale] = useState<Locale>("de");
  const t = APP_TRANSLATIONS[locale];

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = t.documentTitle;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute("content", t.metaDescription);
    }
  }, [locale, t.documentTitle, t.metaDescription]);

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
    </main>
  );
}

export default App;
