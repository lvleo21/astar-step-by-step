import { Game } from './core/Game.js';
import { STRINGS } from './i18n/strings.js';
import { CanvasRenderer } from './ui/CanvasRenderer.js';
import { GameLoop } from './ui/GameLoop.js';
import { GridLayout } from './ui/GridLayout.js';
import { KeyboardInput } from './ui/KeyboardInput.js';
import { NarratorPanel } from './ui/NarratorPanel.js';
import { Palette } from './ui/Palette.js';
import { PauseController } from './ui/PauseController.js';
import { PauseHud } from './ui/PauseHud.js';
import { SettingsPanel } from './ui/SettingsPanel.js';
import { StepButton } from './ui/StepButton.js';
import { ActorsLayer } from './ui/layers/ActorsLayer.js';
import { RouteLayer } from './ui/layers/RouteLayer.js';
import { SearchStepLayer } from './ui/layers/SearchStepLayer.js';
import { SearchWaveLayer } from './ui/layers/SearchWaveLayer.js';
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
    .addLayer(new SearchWaveLayer())
    .addLayer(new RouteLayer({ explorerPosition: ActorsLayer.explorerPosition }))
    .addLayer(new SearchStepLayer())
    .addLayer(new ActorsLayer());

  const keyboard = new KeyboardInput(game).attach();

  const retheme = () => palette.refresh();
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', retheme);

  const narrator = new NarratorPanel(document.getElementById('app'));

  // Settings panel shell (other features add sections) and pause / step mode.
  const app = document.getElementById('app');
  const settings = new SettingsPanel(app);
  const stepSection = settings.addSection('step', STRINGS.stepMode.sectionTitle);
  const stepHint = document.createElement('p');
  stepHint.className = 'settings__hint';
  stepHint.textContent = STRINGS.stepMode.sectionHint;
  stepSection.append(stepHint);
  const panelStep = new StepButton(game, stepSection);
  const pauseHud = new PauseHud(game, app);
  new PauseController(game, settings, keyboard).attach();

  const loop = new GameLoop(game, renderer);
  loop.onFrame((snapshot) => narrator.update(snapshot));
  loop.onFrame((snapshot) => {
    pauseHud.update(snapshot);
    panelStep.update(snapshot);
  });
  loop.start();

  // Handy for manual checks in the devtools console.
  window.astar = { game, renderer, keyboard, loop, narrator, settings };
}

boot();
