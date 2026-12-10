import { Game } from './core/Game.js';
import { STRINGS } from './i18n/strings.js';
import { CanvasRenderer } from './ui/CanvasRenderer.js';
import { GameLoop } from './ui/GameLoop.js';
import { GridLayout } from './ui/GridLayout.js';
import { KeyboardInput } from './ui/KeyboardInput.js';
import { Palette } from './ui/Palette.js';
import { ActorsLayer } from './ui/layers/ActorsLayer.js';
import { RouteLayer } from './ui/layers/RouteLayer.js';
import { TerrainLayer } from './ui/layers/TerrainLayer.js';

/**
 * Composition root: builds the headless Game sized to the screen and wires
 * the adapters (renderer, keyboard, loop) around it.
 */
function boot() {
  document.title = STRINGS.title;
  const canvas = /** @type {HTMLCanvasElement} */ (document.getElementById('field'));
  canvas.setAttribute('aria-label', STRINGS.canvasLabel);

  const { cols, rows } = GridLayout.fit(window.innerWidth, window.innerHeight);
  const game = new Game({ cols, rows, map: 'u', seed: 1 });

  const palette = new Palette();
  const renderer = new CanvasRenderer(canvas, palette)
    .addLayer(new TerrainLayer())
    .addLayer(new RouteLayer({ explorerPosition: ActorsLayer.explorerPosition }))
    .addLayer(new ActorsLayer());

  const keyboard = new KeyboardInput(game).attach();

  const retheme = () => palette.refresh();
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', retheme);

  const loop = new GameLoop(game, renderer);
  loop.start();

  // Handy for manual checks in the devtools console.
  window.astar = { game, renderer, keyboard, loop };
}

boot();
