# A* passo a passo

Browser game that teaches A* step by step. Spec: GitHub issue #1; work is split into sub-issues of #1.

## Development

- Plain HTML, CSS and JavaScript (native ES modules). No frameworks, bundlers or npm dependencies.
- Run: `npm start` (static server on http://127.0.0.1:8000). ES modules do not load from `file://`.
- Test: `npm test` (`node --test`, `node:assert`). Tests live in `test/`; `test/helpers.js` has `parseMap` (ASCII maps) and `recordEvents`.
- Verify in a real browser: `node tools/browse.mjs <url> '<json steps>'` drives headless Chromium (keys, clicks, drags, eval, screenshots) and prints console errors. See the header of the file for the step format. `window.astar` exposes `{ game, renderer, keyboard, loop }` for `eval` steps.

## Architecture

- `src/core/`: headless core. No DOM, no Web Audio, no real clock, no `Math.random` (use `Random`). This is what tests drive.
  - `Game` is the main seam: commands + `tick(dt)` + `snapshot()` + domain events (`EventEmitter`).
  - `Pathfinder.search(grid, start, goal, options)` is the second seam: `{ found, path, cost, trace, gScore, visitedCount, strategy, heuristic }`.
  - Terrains live in `Terrain.js` (`Terrain` ids + `TerrainCatalog`); movement rules shared by search and player live in `Grid` (`stepTarget`, `neighbors`, `enterCost`).
  - Ready-made maps are `MapPreset` subclasses in `src/core/maps/`, registered in `MapCatalog`.
  - Settings keys and validation live in `Settings.js`.
- `src/ui/`: thin adapters. `CanvasRenderer` draws a list of layers (`src/ui/layers/`, each with `draw(view, snapshot)`); add a new layer instead of growing an existing one. Colours come from CSS custom properties via `Palette.get(key)`; define new colours in `css/main.css`.
- `src/i18n/strings.js`: every PT-BR text shown to the player. Code, comments and identifiers are in English.
- `src/main.js`: composition root that wires adapters around the Game.
- Test through the seams only (behaviour, not internals). Adapters (DOM, canvas, audio, input, storage) are verified manually / with `tools/browse.mjs`.
- Never use native `alert` / `confirm` / `prompt`.

## Agent skills

### Issue tracker

Issues are tracked in GitHub Issues (lvleo21/astar-step-by-step) via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default five-role vocabulary (needs-triage, needs-info, ready-for-agent, ready-for-human, wontfix). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` + `docs/adr/` at the repo root. See `docs/agents/domain.md`.
