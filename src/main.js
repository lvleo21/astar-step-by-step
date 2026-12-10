import { AudioEngine } from './audio/AudioEngine.js';
import { GameSoundCues } from './audio/GameSoundCues.js';
import { MusicPlayer } from './audio/MusicPlayer.js';
import { Sfx } from './audio/Sfx.js';
import { Game } from './core/Game.js';
import { Screen } from './core/Screen.js';
import { Settings } from './core/Settings.js';
import { MapCatalog } from './core/maps/MapCatalog.js';
import { STRINGS } from './i18n/strings.js';
import { AboutScreen } from './ui/AboutScreen.js';
import { AlgorithmGuide } from './ui/AlgorithmGuide.js';
import { DemoButtons } from './ui/DemoButtons.js';
import { AutoSave } from './ui/AutoSave.js';
import { CanvasRenderer } from './ui/CanvasRenderer.js';
import { CellSizeControl } from './ui/CellSizeControl.js';
import { ExplorerJolt } from './ui/ExplorerJolt.js';
import { GameLoop } from './ui/GameLoop.js';
import { GameSection } from './ui/GameSection.js';
import { GameStorage } from './ui/GameStorage.js';
import { GridLayout } from './ui/GridLayout.js';
import { Hotbar } from './ui/Hotbar.js';
import { KeyboardInput } from './ui/KeyboardInput.js';
import { MapPicker } from './ui/MapPicker.js';
import { NarratorPanel } from './ui/NarratorPanel.js';
import { Palette } from './ui/Palette.js';
import { GearButton } from './ui/GearButton.js';
import { PauseController } from './ui/PauseController.js';
import { PauseHud } from './ui/PauseHud.js';
import { PauseMenu } from './ui/PauseMenu.js';
import { PointerPainter } from './ui/PointerPainter.js';
import { ResizeController } from './ui/ResizeController.js';
import { ScoreboardPanel } from './ui/ScoreboardPanel.js';
import { SearchSettingsSection } from './ui/SearchSettingsSection.js';
import { SoundSection } from './ui/SoundSection.js';
import { SoundToggles } from './ui/SoundToggles.js';
import { ThemeControl } from './ui/ThemeControl.js';
import { ThemeController } from './ui/ThemeController.js';
import { TitleScreen } from './ui/TitleScreen.js';
import { TouchDpad } from './ui/TouchDpad.js';
import { ActorsLayer } from './ui/layers/ActorsLayer.js';
import { BrushPreviewLayer } from './ui/layers/BrushPreviewLayer.js';
import { CelebrationLayer } from './ui/layers/CelebrationLayer.js';
import { FlagDragLayer } from './ui/layers/FlagDragLayer.js';
import { MagnifierLayer } from './ui/layers/MagnifierLayer.js';
import { ParticleLayer } from './ui/layers/ParticleLayer.js';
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

  // Saved settings first: the cell size decides the grid size the saved map must match.
  const storage = new GameStorage();
  const saved = storage.load();
  const savedSettings = saved?.settings ?? {};
  const { cols, rows } = GridLayout.fit(window.innerWidth, window.innerHeight, new Settings(savedSettings).get('cellSize'));
  // Initial map from ?map=<id> (handy for manual checks), else the saved map when it fits, else the U wall.
  const requestedMap = new URLSearchParams(window.location.search).get('map');
  const map = requestedMap && MapCatalog.has(requestedMap) ? requestedMap : 'u';
  const state = map === requestedMap ? { flagsCaptured: saved?.game?.flagsCaptured } : saved?.game;
  // Every load starts on the title screen, except with ?map=<id>.
  const screen = map === requestedMap ? null : Screen.TITLE;
  const game = new Game({ cols, rows, map, seed: 1, settings: savedSettings, state, screen });

  const palette = new Palette();
  const renderer = new CanvasRenderer(canvas, palette)
    .addLayer(new TerrainLayer())
    .addLayer(new SearchWaveLayer())
    .addLayer(new RouteLayer({ explorerPosition: ActorsLayer.explorerPosition }))
    .addLayer(new SearchStepLayer())
    .addLayer(new ActorsLayer({ jolt: new ExplorerJolt(game) }))
    .addLayer(new ParticleLayer(game))
    .addLayer(new CelebrationLayer(game));
  const painter = new PointerPainter(game, renderer, canvas).attach();
  renderer.addLayer(new BrushPreviewLayer({ hoverCell: () => painter.hoverCell }));
  renderer.addLayer(new MagnifierLayer());
  renderer.addLayer(new FlagDragLayer({ dragCell: () => painter.flagDragCell, canPlace: (cell) => game.canPlaceFlag(cell) }));

  const keyboard = new KeyboardInput(game).attach();
  keyboard.bind('KeyC', () => game.setSetting('creative', !game.getSetting('creative')));
  const hotbar = new Hotbar(document.getElementById('app'), game).bindKeys(keyboard);

  // Theme setting → data-theme on <html>; the palette is re-read on every theme change.
  const theme = new ThemeController(game, palette).attach();

  const narrator = new NarratorPanel(document.getElementById('app'));
  if (saved?.narratorCollapsed != null) narrator.setCollapsed(saved.narratorCollapsed);
  const scoreboard = new ScoreboardPanel(narrator.body);

  // Screens: the pause menu (settings tabs) follows game.screen; gear, Esc and P drive it.
  const app = document.getElementById('app');
  const tabs = STRINGS.pauseMenu.tabs;
  const pauseMenu = new PauseMenu(game, app);
  new SearchSettingsSection(game, pauseMenu.addTab('search', tabs.search));
  const mapPicker = new MapPicker(game, pauseMenu.addTab('maps', tabs.maps));
  const gameSection = new GameSection(game, pauseMenu.addTab('game', tabs.game));
  const soundTab = pauseMenu.addTab('sound', tabs.sound);
  const gear = new GearButton(game, app);
  const pauseHud = new PauseHud(game, app);
  new PauseController(game, keyboard).attach();
  // Responsive grid: cell size control and refit on window / cell size changes.
  gameSection.addControl(new CellSizeControl(game).element);
  gameSection.addControl(new ThemeControl(game).element);
  const resizer = new ResizeController(game, app).attach();
  // Persistence: settings, map, flags captured and narrator state, saved on changes.
  const autoSave = new AutoSave(game, storage, { narrator }).attach();

  // Sound: nothing plays before the first key or touch (autoplay rules).
  const audio = new AudioEngine().bindSettings(game).unlockOn(window);
  const sfx = new Sfx(audio);
  new GameSoundCues(game, sfx).attach();
  const music = new MusicPlayer(audio, game).attach();
  new SoundSection(game, soundTab, { onEffectsPreview: () => sfx.preview() });
  // Effects and music on/off beside the gear, always visible.
  new SoundToggles(game, app, { onEffectsOn: () => sfx.preview() });

  // About screen: shown whenever 'about' is the top screen; Voltar / Esc go back.
  const about = new AboutScreen(game, app);

  // Title screen: shown on every load (except ?map=) and from the menu's Tela inicial; Enter = Iniciar.
  const titleScreen = new TitleScreen(game, app);

  // Algorithm guide: shown whenever 'guide' is the top screen (title screen or pause menu); Voltar / Esc go back.
  const guide = new AlgorithmGuide(game, app);
  // Demos: "Ver no jogo" at the end of the guide tabs.
  const demos = new DemoButtons(game, guide);

  const loop = new GameLoop(game, renderer);
  loop.onFrame((snapshot) => narrator.update(snapshot));
  loop.onFrame((snapshot) => mapPicker.update(snapshot));
  loop.onFrame((snapshot) => scoreboard.update(snapshot));
  loop.onFrame((snapshot) => pauseHud.update(snapshot));
  loop.onFrame((snapshot) => hotbar.update(snapshot));
  loop.onFrame((snapshot) => gameSection.update(snapshot));
  loop.onFrame((snapshot) => painter.update(snapshot));
  const dpad = new TouchDpad(app, game, { avoid: [hotbar.element] }).attach();
  loop.onFrame((snapshot) => dpad.update(snapshot));
  loop.start();

  // Handy for manual checks in the devtools console.
  window.astar = { game, renderer, keyboard, loop, narrator, pauseMenu, gear, hotbar, painter, gameSection, dpad };
  window.astar.resizer = resizer;
  Object.assign(window.astar, { audio, sfx, music });
  window.astar.theme = theme;
  window.astar.autoSave = autoSave;
  window.astar.about = about;
  window.astar.titleScreen = titleScreen;
  window.astar.guide = guide;
  window.astar.demos = demos;
}

boot();
