export type Locale = "de" | "en";

export interface LifeCanvasTranslations {
    start: string;
    pause: string;
    step: string;
    addGlider: string;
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
        addGlider: "Glider setzen",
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
        addGlider: "Add Glider",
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

