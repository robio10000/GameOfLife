# Conway's Game of Life

An interactive implementation of Conway's Game of Life on an unbounded 2D grid, built with React, TypeScript, and HTML5 Canvas. Designed to run both as a standalone web app and as an embeddable React component inside another Vite + React project.

## Technical Decisions

- **Sparse Grid (`src/game/infiniteGrid.ts`):** Live cells are stored in a `ReadonlySet<CellKey>` using 52-bit numeric coordinate packing (26-bit signed X/Y packed into a safe JS integer with zero string allocations per tick). Each generation only counts neighbors around active cells (`O(live cells)`), covering a 67M × 67M coordinate space.
- **Drift-Free `requestAnimationFrame` Loop (`src/hooks/useSimulation.ts`):** Simulation state (`cells`, `generation`, `isRunning`, `fps`) is managed atomically via `useReducer`. Ticks are driven by a `requestAnimationFrame` fixed-timestep accumulator with frame-delta clamping (`250 ms`) and step capping (`5` steps/frame) to avoid timer drift and spiral-of-death freezes after tab switches.
- **Decoupled Canvas Renderer & Viewport Culling (`src/canvas/renderGrid.ts`):** Drawing is a pure, React-independent function that only renders grid lines and live cells intersecting the visible viewport. Canvas backing-buffer resizing (`devicePixelRatio`) is separated from the frame render loop so panning, zooming, and stepping never reallocate the canvas buffer.
- **Responsive HiDPI Sizing (`src/hooks/useElementSize.ts`, `src/game/viewport.ts`):** A `ResizeObserver` tracks the container's CSS dimensions and keeps the backing buffer at a 1:1 physical pixel ratio (including `matchMedia` DPR updates when moving between displays). `resizeViewport` keeps the world center invariant across window resizes and orientation changes.
- **Type-Safe Interaction State Machine (`src/hooks/useCanvasInteraction.ts`):** Mouse painting, mouse/touch panning, tap-to-toggle, wheel zoom-to-cursor, and two-finger pinch-zoom/pan are modeled as a discriminated union (`idle | pan | paint | tapCandidate | pinch`).
- **Embed Isolation (`src/index.ts`, `src/components/GameOfLife.module.css`):** Component styles are scoped via CSS Modules with `--gol-*` custom properties and fallbacks. Keyboard shortcuts default to `"focused"` mode so embedded instances do not hijack `Space` scrolling on the host page. Document metadata (`<title>`, `lang`, `<meta>`) and legal notices live strictly in the standalone shell (`src/App.tsx`).

## Controls

- **Desktop:** Left-click & drag to paint/erase cells · Right-click, middle-click, or `Shift + Drag` to pan · Mouse wheel to zoom toward the cursor.
- **Touch:** Tap to toggle a cell · Single-finger drag to pan · Two-finger pinch to zoom and pan.
- **Keyboard Shortcuts:**
  - `Space` — Start / Pause
  - `N` or `ArrowRight` — Advance one generation (when paused)
  - `R` — Generate random region around the viewport center
  - `C` — Clear grid

## Embedding as a React Component

Build the library bundle (`npm run build:lib`) to emit `dist-lib/index.js`, `dist-lib/index.d.ts`, and `dist-lib/style.css` (with `react` and `react-dom` as peer dependencies), then import the component and its scoped stylesheet via package exports:

```tsx
import { GameOfLife, type Locale, type RenderGridTheme } from "game-of-life";
import "game-of-life/style.css";

export function EmbeddedDemo() {
  return (
    <GameOfLife
      defaultLocale="en"
      initialFps={15}
      keyboardShortcuts="focused"
      className="my-gol-theme"
    />
  );
}
```

### Props (`GameOfLifeProps`)

| Prop                   | Type                                  | Default     | Description                                                          |
| ---------------------- | ------------------------------------- | ----------- | -------------------------------------------------------------------- |
| `width`                | `number`                              | `undefined` | Optional `max-width` in px; fills host container when omitted        |
| `height`               | `number`                              | `undefined` | Optional fixed canvas height in px; responsive aspect ratio if unset |
| `initialFps`           | `number`                              | `12`        | Initial simulation speed (`1–60`)                                    |
| `locale`               | `"de" \| "en"`                        | `undefined` | Controlled locale                                                    |
| `defaultLocale`        | `"de" \| "en"`                        | `"de"`      | Initial locale when uncontrolled                                     |
| `onLocaleChange`       | `(locale: Locale) => void`            | `undefined` | Called when the user switches language                               |
| `showLanguageSwitcher` | `boolean`                             | `true`      | Show or hide the built-in DE/EN switcher                             |
| `keyboardShortcuts`    | `"focused" \| "global" \| "disabled"` | `"focused"` | Scope for keyboard shortcuts                                         |
| `translations`         | `Partial<LifeCanvasTranslations>`     | `undefined` | Override individual UI labels                                        |
| `theme`                | `Partial<RenderGridTheme>`            | `undefined` | Override canvas colors (`background`, `gridLine`, `aliveCell`)       |
| `className`            | `string`                              | `undefined` | Extra class applied to the root wrapper (useful for theming)         |

### Theming with CSS Custom Properties

All UI tokens in `GameOfLife.module.css` use the `--gol-*` prefix with built-in dark-theme fallbacks. Override any subset on a parent container or via `className`:

```css
.my-gol-theme {
  --gol-accent: #38bdf8;
  --gol-accent-bright: #7dd3fc;
  --gol-primary-bg: #0369a1;
  --gol-primary-bg-hover: #075985;
  --gol-surface: rgba(15, 23, 42, 0.9);
  --gol-radius: 14px;
  --gol-canvas-aspect-ratio: 16 / 9;
}
```

Available token groups:

- **Surfaces & Borders:** `--gol-surface`, `--gol-surface-subtle`, `--gol-border`, `--gol-border-subtle`, `--gol-canvas-bg`, `--gol-canvas-grid`, `--gol-canvas-cell` (defaults to `--gol-accent`)
- **Text & Typography:** `--gol-text`, `--gol-text-secondary`, `--gol-text-muted`, `--gol-font-family`, `--gol-font-mono`
- **Controls & States:** `--gol-control-bg`, `--gol-control-bg-hover`, `--gol-control-border`, `--gol-control-border-hover`, `--gol-control-text`, `--gol-accent`, `--gol-accent-bright`, `--gol-accent-soft`, `--gol-primary-bg`, `--gol-primary-bg-hover`, `--gol-primary-text`, `--gol-running-bg`, `--gol-running-bg-hover`, `--gol-running-border`, `--gol-running-border-hover`, `--gol-running-text`
- **Layout & Shape:** `--gol-radius`, `--gol-control-radius`, `--gol-canvas-shadow`, `--gol-canvas-aspect-ratio`, `--gol-canvas-min-height`, `--gol-canvas-max-height`

## Project Structure

```text
src/
├── canvas/
│   ├── renderGrid.ts                 # Pure 2D canvas renderer & DPR buffer sync
│   └── renderGrid.test.ts
├── components/
│   ├── GameOfLife.tsx                # Public embeddable component
│   ├── GameOfLife.module.css         # Scoped styles with --gol-* tokens
│   ├── GameOfLife.test.tsx           # Integration tests
│   ├── LifeCanvas.tsx                # Responsive HiDPI canvas wrapper
│   ├── SimulationToolbar.tsx         # Start/Pause, Step, Random, Clear, Reset View
│   ├── PatternPicker.tsx             # Pattern selector & insert action
│   ├── SimulationStats.tsx           # Generation, live cell count, zoom
│   └── LanguageSwitcher.tsx          # DE / EN toggle
├── game/
│   ├── infiniteGrid.ts               # Sparse grid step & CellKey helpers
│   ├── viewport.ts                   # World <-> screen transforms, pan, zoom, resize
│   ├── patterns.ts                   # Classic patterns & stamping helpers
│   └── *.test.ts
├── hooks/
│   ├── useSimulation.ts              # Reducer + rAF delta-time loop
│   ├── useCanvasInteraction.ts       # Pointer, touch, pinch, wheel & cursor state
│   ├── useKeyboardShortcuts.ts       # Focus-scoped / global keyboard shortcuts
│   ├── useElementSize.ts             # ResizeObserver container measurement
│   ├── useControllableLocale.ts      # Controlled / uncontrolled locale hook
│   └── *.test.ts
├── i18n/
│   └── translations.ts               # DE / EN UI & standalone shell copy
├── App.tsx                           # Standalone demo shell (metadata & legal footer)
├── index.ts                          # Public entry point for embedding
└── main.tsx
```

## Local Development

```bash
npm install
npm run dev
```

### Quality Checks

```bash
npm run format:check   # Prettier check
npm run lint           # Oxlint (TypeScript, React, jsx-a11y, Vitest)
npm test               # Vitest unit & Testing Library integration tests
npm run build          # TypeScript project build + Vite production bundle
npm run build:lib      # ESM library bundle (dist-lib/index.js, style.css, .d.ts)
```

## Docker / Podman Deployment

The repository includes a multi-stage `Dockerfile` (`node:22-alpine` → `nginxinc/nginx-unprivileged:1.27-alpine`), an Nginx config with gzip compression, long-lived asset caching, security headers, and a `/health` endpoint, plus `docker-compose.yml`:

```bash
# Build and start on http://localhost:8080
docker compose up -d --build

# Or use a custom host port
PORT=3000 docker compose up -d --build
```

Works out of the box with both Docker and rootless Podman (`read_only: true` filesystem, non-root port `8080`).

## License

Licensed under the [Apache License 2.0](./LICENSE). See [NOTICE](./NOTICE) for attribution details.
