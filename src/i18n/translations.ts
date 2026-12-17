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
    speedLabel: (fps: number) => string;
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
        speedLabel: (fps) => `Tempo (${fps} FPS)`,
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
        speedLabel: (fps) => `Speed (${fps} FPS)`,
        generation: "Gen",
        cells: "Cells",
        zoom: "Zoom",
        hint: "Left click: Toggle cell · Right / Middle click / Shift + Drag: Pan · Scroll: Zoom to cursor",
        languageLabel: "Select language",
    },
};

