import type { PatternId } from "../game/patterns";

export type Locale = "de" | "en";

export interface LifeCanvasTranslations {
  start: string;
  pause: string;
  step: string;
  insertPattern: string;
  patternSelectLabel: string;
  patterns: Record<PatternId, string>;
  random: string;
  clear: string;
  resetView: string;
  speed: string;
  generation: string;
  cells: string;
  zoom: string;
  hint: string;
  languageLabel: string;
  controlsLabel: string;
  canvasLabel: string;
  statusRunning: string;
  statusPaused: string;
  statusStepped: string;
  statusRandomized: string;
  statusCleared: string;
  statusViewReset: string;
  statusPatternInserted: string;
}

export const SUPPORTED_LOCALES: readonly {
  code: Locale;
  label: string;
  name: string;
}[] = [
  { code: "de", label: "DE", name: "Deutsch" },
  { code: "en", label: "EN", name: "English" },
];

export const TRANSLATIONS: Record<Locale, LifeCanvasTranslations> = {
  de: {
    start: "Start",
    pause: "Pause",
    step: "Ein Schritt",
    insertPattern: "Setzen",
    patternSelectLabel: "Muster auswählen",
    patterns: {
      glider: "Gleiter (Glider)",
      lwss: "Leichtes Raumschiff (LWSS)",
      blinker: "Blinker",
      toad: "Kröte (Toad)",
      beacon: "Leuchtfeuer (Beacon)",
      pulsar: "Pulsar",
      rPentomino: "R-Pentomino",
      acorn: "Acorn",
      gosperGliderGun: "Gosper-Gleiterkanone",
    },
    random: "Zufall",
    clear: "Leeren",
    resetView: "Zentrieren",
    speed: "Tempo",
    generation: "Gen",
    cells: "Zellen",
    zoom: "Zoom",
    hint: "Klicken / Ziehen: Zellen malen · Rechtsklick / Shift + Ziehen / Touch: Verschieben · Mausrad / Pinch: Zoom · Leertaste / N / R / C",
    languageLabel: "Sprache wählen",
    controlsLabel: "Simulationssteuerung",
    canvasLabel: "Interaktives Spielfeld für Conways Game of Life",
    statusRunning: "Simulation gestartet.",
    statusPaused: "Simulation pausiert.",
    statusStepped: "Eine Generation weitergeschaltet.",
    statusRandomized: "Zufälliges Muster erzeugt.",
    statusCleared: "Spielfeld geleert.",
    statusViewReset: "Ansicht zentriert.",
    statusPatternInserted: "Muster eingefügt",
  },
  en: {
    start: "Start",
    pause: "Pause",
    step: "Step",
    insertPattern: "Insert",
    patternSelectLabel: "Select pattern",
    patterns: {
      glider: "Glider",
      lwss: "Lightweight Spaceship (LWSS)",
      blinker: "Blinker",
      toad: "Toad",
      beacon: "Beacon",
      pulsar: "Pulsar",
      rPentomino: "R-Pentomino",
      acorn: "Acorn",
      gosperGliderGun: "Gosper Glider Gun",
    },
    random: "Random",
    clear: "Clear",
    resetView: "Reset View",
    speed: "Speed",
    generation: "Gen",
    cells: "Cells",
    zoom: "Zoom",
    hint: "Click / Drag: Paint cells · Right-click / Shift + Drag / Touch: Pan · Scroll / Pinch: Zoom · Space / N / R / C",
    languageLabel: "Select language",
    controlsLabel: "Simulation controls",
    canvasLabel: "Interactive Conway's Game of Life grid",
    statusRunning: "Simulation started.",
    statusPaused: "Simulation paused.",
    statusStepped: "Advanced one generation.",
    statusRandomized: "Random pattern generated.",
    statusCleared: "Grid cleared.",
    statusViewReset: "View centered.",
    statusPatternInserted: "Pattern inserted",
  },
};

export interface AppTranslations {
  documentTitle: string;
  metaDescription: string;
  title: string;
  subtitle: string;
  rules: string;
  footerNavLabel: string;
  imprint: string;
  privacy: string;
  imprintNotice: string;
  privacyNotice: string;
}

export const APP_TRANSLATIONS: Record<Locale, AppTranslations> = {
  de: {
    documentTitle: "Conways Game of Life — Unendliches Spielfeld",
    metaDescription:
      "Interaktive Simulation von Conways Game of Life auf einem unendlichen Spielfeld mit Pan, Zoom und klassischen Mustern.",
    title: "Conway's Game of Life",
    subtitle: "Zellulärer Automat auf einem unendlichen Spielfeld",
    rules:
      "Regeln: Eine tote Zelle mit genau 3 Nachbarn wird lebendig · Eine lebende Zelle überlebt mit 2 oder 3 Nachbarn.",
    footerNavLabel: "Rechtliche Hinweise",
    imprint: "Impressum",
    privacy: "Datenschutz (DSGVO)",
    imprintNotice:
      "Platzhalter für Impressumsangaben gemäß § 5 DDG (z. B. Name, Anschrift, Kontakt).",
    privacyNotice:
      "Diese Anwendung läuft vollständig lokal im Browser. Es werden keine personenbezogenen Daten gespeichert oder an Dritte übertragen.",
  },
  en: {
    documentTitle: "Conway's Game of Life — Infinite Grid",
    metaDescription:
      "Interactive simulation of Conway's Game of Life on an infinite grid with pan, zoom, and classic patterns.",
    title: "Conway's Game of Life",
    subtitle: "Cellular automaton on an infinite grid",
    rules:
      "Rules: A dead cell with exactly 3 neighbors becomes alive · A live cell survives with 2 or 3 neighbors.",
    footerNavLabel: "Legal notices",
    imprint: "Imprint",
    privacy: "Privacy Policy (GDPR)",
    imprintNotice:
      "Placeholder for legal imprint details (e.g. operator name, address, contact).",
    privacyNotice:
      "This application runs entirely locally in your browser. No personal data is stored or transmitted to third parties.",
  },
};
