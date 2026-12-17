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
    speed: string;
    generation: string;
    cells: string;
    zoom: string;
    hint: string;
    languageLabel: string;
}

export const SUPPORTED_LOCALES: readonly { code: Locale; label: string; name: string }[] = [
    { code: "de", label: "DE", name: "Deutsch" },
    { code: "en", label: "EN", name: "English" },
];

export const TRANSLATIONS: Record<Locale, LifeCanvasTranslations> = {
    de: {
        start: "Start",
        pause: "Pause",
        step: "Ein Schritt",
        insertPattern: "Setzen",
        patternSelectLabel: "Pattern auswählen",
        patterns: {
            glider: "Glider",
            lwss: "Leichtes Raumschiff (LWSS)",
            blinker: "Blinker",
            toad: "Kröte (Toad)",
            beacon: "Leuchtfeuer (Beacon)",
            pulsar: "Pulsar",
            rPentomino: "R-Pentomino",
            acorn: "Eichel (Acorn)",
            gosperGliderGun: "Gosper-Gleiterkanone",
        },
        random: "Zufall",
        clear: "Leeren",
        speed: "Tempo",
        generation: "Gen",
        cells: "Zellen",
        zoom: "Zoom",
        hint: "Linksklick: Zelle umschalten · Rechtsklick / Mittelklick / Shift + Ziehen: Bewegen · Mausrad: Zoom auf Cursor",
        languageLabel: "Sprache wählen",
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
        speed: "Speed",
        generation: "Gen",
        cells: "Cells",
        zoom: "Zoom",
        hint: "Click / Drag: Paint cells · Right / Shift + Drag / Touch: Pan · Scroll / Pinch: Zoom · Space / N / R / C",
        languageLabel: "Select language",
    },
};

export interface AppTranslations {
    documentTitle: string;
    metaDescription: string;
    title: string;
    subtitle: string;
    rules: string;
}

export const APP_TRANSLATIONS: Record<Locale, AppTranslations> = {
    de: {
        documentTitle: "Conway's Game of Life — Unendliches Spielfeld",
        metaDescription:
            "Interaktive Simulation von Conways Game of Life auf einem unendlichen Spielfeld mit Pan, Zoom und klassischen Mustern.",
        title: "Conway's Game of Life",
        subtitle: "Zellulärer Automat auf einem unendlichen Spielfeld",
        rules: "Regeln: Eine tote Zelle mit genau 3 Nachbarn wird lebendig · Eine lebende Zelle überlebt mit 2 oder 3 Nachbarn.",
    },
    en: {
        documentTitle: "Conway's Game of Life — Infinite Grid",
        metaDescription:
            "Interactive simulation of Conway's Game of Life on an infinite grid with pan, zoom, and classic patterns.",
        title: "Conway's Game of Life",
        subtitle: "Cellular automaton on an infinite grid",
        rules: "Rules: A dead cell with exactly 3 neighbors becomes alive · A live cell survives with 2 or 3 neighbors.",
    },
};

