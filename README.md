# Conway's Game of Life — Infinite Grid

An interactive, responsive implementation of **Conway's Game of Life** on an **unbounded (infinite) 2D grid**, built with React, TypeScript, and HTML5 Canvas.

<!-- Optional: Add a screenshot or demo GIF here -->
<!-- ![Game of Life Demo](./docs/demo.png) -->

## Features

- **Infinite Sparse Grid:** Simulates any coordinate space (positive and negative) without fixed board boundaries.
- **Smooth Pan & Zoom:**
  - **Desktop:** Left-click & drag to paint/erase cells, right-click / middle-click / `Shift + Drag` to pan, mouse wheel to zoom toward the cursor.
  - **Touch / Mobile:** Single-finger tap to toggle cells, single-finger drag to pan, two-finger pinch to zoom and pan simultaneously.
- **Classic Patterns:** Insert Glider, LWSS, Blinker, Toad, Beacon, Pulsar, R-Pentomino, Acorn, or Gosper Glider Gun centered in the current viewport.
- **Simulation Controls:** Start/Pause, single-step execution, adjustable speed (`1–60 FPS`), random region generator, clear board, and live stats (generation, living cells, zoom).
- **Bilingual UI (DE / EN):** Instant language switching that also synchronizes `document.documentElement.lang`, `<title>`, and `<meta name="description">`.
- **Keyboard Shortcuts:**
  - `Space` — Start / Pause
  - `N` or `→` — Advance one generation (when paused)
  - `R` — Generate random cells
  - `C` — Clear grid

## Architecture & Technical Highlights

- **Sparse State Representation (`src/game/infiniteGrid.ts`):** Living cells are stored in a `Set<string>` (`"x,y"` keys), and `stepInfiniteGrid` only evaluates neighbors of living cells (`O(living cells)` instead of scanning a full grid).
- **Viewport Culling & HiDPI Canvas (`src/components/InfiniteLifeCanvas.tsx`):** Only cells and grid lines visible in the current viewport are drawn, scaled cleanly for `window.devicePixelRatio`.
- **Responsive Coordinate Scaling (`src/game/gameFunctions.ts`):** Pointer and wheel coordinates are mapped from CSS pixels (`DOMRect`) to logical canvas coordinates so interactions stay pixel-accurate on viewports smaller than `900px`.
- **Clean Separation:** Pure game logic and pattern definitions in `src/game/` are decoupled from React rendering and tested independently.

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, CSS Modules
- **Testing & Linting:** Vitest, Oxlint
- **Automation & CI:** Husky (`pre-commit` & `pre-push` hooks), GitHub Actions (`.github/workflows/ci.yml`)

## Getting Started

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Run linter
npm run lint

# Run unit tests
npm test

# Build for production
npm run build
```

## Project Structure

```text
src/
├── components/
│   ├── InfiniteLifeCanvas.tsx        # Canvas rendering, pointer/touch & keyboard controls
│   └── InfiniteLifeCanvas.module.css # Responsive dark UI & toolbar styles
├── game/
│   ├── infiniteGrid.ts               # Sparse infinite grid & simulation step
│   ├── gameFunctions.ts              # World <-> screen coordinate transforms
│   ├── patterns.ts                   # Classic Game of Life patterns & helpers
│   └── *.test.ts                     # Unit tests (Vitest)
├── i18n/
│   └── translations.ts               # DE / EN translations
├── App.tsx                           # App shell, header & locale synchronization
└── main.tsx
```
