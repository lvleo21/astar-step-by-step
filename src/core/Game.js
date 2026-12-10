import { DemoCatalog } from './DemoCatalog.js';
import { EventEmitter } from './EventEmitter.js';
import { FlagSpawner } from './FlagSpawner.js';
import { History } from './History.js';
import { MapCatalog } from './maps/MapCatalog.js';
import { Narrator } from './Narrator.js';
import { PaintStroke } from './PaintStroke.js';
import { Pathfinder } from './Pathfinder.js';
import { PlayerMotion } from './PlayerMotion.js';
import { Random } from './Random.js';
import { SavedGame } from './SavedGame.js';
import { Scoreboard } from './Scoreboard.js';
import { isScreen, Screen } from './Screen.js';
import { SearchWave } from './SearchWave.js';
import { SEARCH_SETTING_KEYS, Settings } from './Settings.js';
import { Terrain, TerrainCatalog } from './Terrain.js';
import { Tool } from './Tool.js';

/**
 * Headless game core: the main seam. It owns the map, the explorer, the flag
 * and the current search. Adapters drive it with commands and tick(dt), and
 * read it through snapshot() and domain events. No DOM, no real clock.
 *
 * Domain events (payloads in parentheses):
 * - moved ({from, to})
 * - bumped ({cell, direction})
 * - enteredTerrain ({cell, terrain, key, cost}) on arriving at a cell whose terrain differs from the previous one
 * - routeChanged ({route, previous, reason})
 * - noPath ({reason})
 * - flagCaptured ({cell, count, next, route}): emitted after the flag moved to
 *   `next` and the route to it was recomputed (that routeChanged has reason 'flagCaptured')
 * - mapLoaded ({map})
 * - settingsChanged ({key, value})
 * - paused ({})
 * - resumed ({})
 * - searchStepped ({index, total, step, x, y, strategy, isGoal, isLast, found})
 * - waveTick ({step, total, done}) when tick() reveals more steps of the animated wave
 * - scoreboardUpdated ({reason, setting, initial, strategy, heuristic, options, minCost, previousCost, scoreboard}):
 *   emitted at the end of every route recompute, after routeChanged/noPath. `setting` is the
 *   changed key when reason is 'settings' (else null), `initial` is true for the first search
 *   of a map, `heuristic` the effective heuristic name and `previousCost` the cost of the
 *   previous route (null when there was none)
 *
 * Pause and step mode: while paused, tick() freezes the explorer and the
 * wave, and direction presses are ignored. stepSearch() then reveals one
 * more examined cell of the current trace (starting over when the wave had
 * finished). Resuming leaves step mode and the wave keeps animating from the
 * stepped position; a recompute while paused restarts the (frozen) wave.
 * - painted ({cells, terrain}) once per paint call, with the cells whose terrain changed
 * - mapCleared ({cells}) with the cells turned back to grass
 *
 * Undo / redo: a whole brush stroke, a clear map and a flag move are one
 * history entry each; loading a map clears the history.
 * - flagMoved ({from, to})
 * - undone ({cells, flag}) / redone ({cells, flag}): cells whose terrain changed back
 *   (or again) and the flag move ({from, to}) or null
 * - cellInspected (magnifier payload, see inspectCell())
 *
 * Screens (ADR-0001): a stack of screen ids (see Screen.js) drawn over the
 * field. While any screen is open the game is paused, cannot be resumed and
 * ignores play commands (directions, painting, moving the flag, picking a
 * tool, undo / redo, stepping). Emptying the stack brings back the pause
 * state from before the first screen opened (running, or a light pause);
 * start() always runs and enterStepMode() always leaves a light pause.
 * A new Game starts on the title screen (see the `screen` option).
 * - screenChanged ({screen, previous}): the top screen (null when none) and the one before
 *
 * Demos (see DemoCatalog.js): playDemo(id) loads a ready-made map with the
 * search settings of one lesson of the algorithm guide, closes every screen
 * and runs.
 * - demoStarted ({demo, scoreboard}) last, once the demo map, its settings and its route are in place
 */
export class Game extends EventEmitter {
  #grid;
  #flag;
  #motion;
  #settings;
  #search = null;
  /** The three strategies on the current map, start and goal (see Scoreboard). */
  #scoreboard = null;
  #mapId;
  #seed;
  #time = 0;
  #wave;
  #narrator;
  /** Runtime randomness (flag spawns), seeded from the same seed as the presets. */
  #random;
  #flagSpawner;
  #flagsCaptured = 0;
  #paused = false;
  /** Open screens, bottom first (see Screen.js). */
  #screens = [];
  /** Whether the game was paused when the first screen of the stack opened. */
  #pausedBeforeScreens = false;
  /** Trace index revealed by the last stepSearch(), -1 outside step mode. */
  #stepIndex = -1;
  /** @type {PaintStroke|null} brush stroke in progress (press → release) */
  #stroke = null;
  /** Whether the player edited the map since the last map load. */
  #mapDirty = false;
  /** Undo / redo stacks of map edits. */
  #history = new History();
  /** Magnifier: the inspected cell (-1 when none) and its numbers in the current search. */
  #inspected = -1;
  #inspection = null;

  /**
   * @param {object} options
   * @param {number} [options.cols] grid size when building a preset
   * @param {number} [options.rows]
   * @param {number} [options.seed] RNG seed for presets and spawns
   * @param {string} [options.map] preset id (default 'u')
   * @param {import('./Grid.js').Grid} [options.grid] custom map instead of a preset (tests)
   * @param {number} [options.start] explorer cell for a custom map
   * @param {number} [options.goal] flag cell for a custom map
   * @param {Record<string, unknown>} [options.settings]
   * @param {number} [options.baseStepMs]
   * @param {number} [options.waveDurationMs] time the search wave takes to replay a whole trace
   *   (initial value of the waveDurationMs setting; settings.waveDurationMs wins)
   * @param {unknown} [options.state] state saved by exportState() (e.g. before a page reload):
   *   its map replaces the preset when it is valid and sized cols × rows, and its captured flags
   *   count is kept either way. Invalid data is ignored. The restored map starts with an empty
   *   undo history, like a loaded preset.
   * @param {string|null} [options.screen] screen open from the start (paused, no events): the
   *   title screen unless told otherwise; null starts running (e.g. ?map=<id> skips the title screen)
   */
  constructor({ cols = 29, rows = 17, seed = 1, map = 'u', grid, start, goal, settings = {}, baseStepMs = 130, waveDurationMs = SearchWave.DEFAULT_DURATION_MS, state, screen = Screen.TITLE } = {}) {
    super();
    if (screen !== null && !isScreen(screen)) throw new RangeError(`Unknown screen: ${screen}`);
    this.#seed = seed;
    this.#random = new Random(seed);
    this.#flagSpawner = new FlagSpawner(this.#random);
    this.#settings = new Settings({ waveDurationMs, ...settings });
    this.#motion = new PlayerMotion(0, { baseStepMs });
    this.#wave = new SearchWave({ durationMs: this.#settings.get('waveDurationMs') });
    this.#narrator = new Narrator(this);
    this.#flagsCaptured = SavedGame.readFlagsCaptured(state) ?? 0;
    const saved = grid ? null : SavedGame.readMap(state, Math.max(cols, MapCatalog.MIN_COLS), Math.max(rows, MapCatalog.MIN_ROWS));
    if (grid) this.#install({ grid: grid.clone(), start, goal }, null);
    else if (saved) {
      this.#install(saved, saved.id);
      this.#mapDirty = saved.dirty;
    } else this.#install(MapCatalog.build(map, cols, rows, seed), map);
    if (screen !== null) {
      this.#screens.push(screen);
      this.#paused = true;
    }
  }

  // ---------------------------------------------------------------- commands

  /** @param {'up'|'down'|'left'|'right'} direction */
  pressDirection(direction) {
    if (this.#paused) return;
    this.#motion.press(direction);
  }

  releaseDirection(direction) {
    this.#motion.release(direction);
  }

  /** Release every held direction (e.g. when the window loses focus). */
  releaseAllDirections() {
    this.#motion.releaseAll();
  }

  /** Advance the simulation by `dt` milliseconds. */
  tick(dt) {
    if (!(dt > 0) || this.#paused) return;
    this.#time += dt;
    // Advance the wave before moving: a recompute in this tick restarts it at step 0.
    const waveStep = this.#wave.step;
    this.#wave.advance(dt);
    if (this.#wave.step > waveStep) this.emit('waveTick', { step: this.#wave.step, total: this.#wave.total, done: this.#wave.done });
    const events = this.#motion.update(dt, this.#grid, { diagonal: this.#settings.get('diagonal') });
    for (const event of events) {
      if (event.type === 'moved') {
        this.emit('moved', { from: event.from, to: event.to });
        this.#emitTerrainChange(event.from, event.to);
        if (event.to === this.#flag) this.#captureFlag();
        else this.#recomputeRoute('moved');
      } else if (event.type === 'bumped') {
        this.emit('bumped', { cell: event.cell, direction: event.direction });
      }
    }
  }

  /**
   * Replace the map with a ready-made preset sized like the current grid.
   * This is the single command that swaps in a preset (it emits mapLoaded):
   * anything that must start over with a new map, like the undo history,
   * resets here. Presets that build a new map on every load ('random') get a
   * fresh seed drawn from the runtime Random unless `seed` is given, so the
   * sequence of maps is still reproducible from the Game seed. Pause state is
   * left as it was.
   */
  loadMap(id, { cols = this.#grid.cols, rows = this.#grid.rows, seed } = {}) {
    if (seed !== undefined) this.#seed = seed;
    const mapSeed = seed ?? (MapCatalog.freshSeedOnLoad(id) ? 1 + this.#random.int(2147483646) : this.#seed);
    this.#install(MapCatalog.build(id, cols, rows, mapSeed), id);
  }

  /**
   * Rebuild the current ready-made map at a new grid size (the window or the
   * cell size changed). It goes through loadMap, so the drawing and the undo
   * history are dropped and the map is clean again. A custom map (no preset)
   * cannot be rebuilt.
   * @returns {boolean} whether the map was rebuilt
   */
  resize(cols, rows) {
    if (!Number.isInteger(cols) || !Number.isInteger(rows) || cols < 1 || rows < 1) {
      throw new RangeError(`Invalid grid size: ${cols}x${rows}`);
    }
    if (this.#mapId === null) return false;
    this.loadMap(this.#mapId, { cols, rows });
    return true;
  }

  /**
   * Picking a tool or a brush size is a play command: ignored while a screen is open.
   * @returns {boolean} whether the value changed
   */
  setSetting(key, value) {
    if (this.#screens.length && Game.#PLAY_SETTING_KEYS.includes(key)) return false;
    const changed = this.#settings.set(key, value);
    if (!changed) return false;
    this.emit('settingsChanged', { key, value });
    if (key === 'waveDurationMs') this.#wave.durationMs = value;
    if (SEARCH_SETTING_KEYS.includes(key)) this.#recomputeRoute('settings', key);
    if (key === 'creative' && !value) this.endStroke();
    return true;
  }

  getSetting(key) {
    return this.#settings.get(key);
  }

  /** Freeze the explorer and the wave. @returns {boolean} whether it changed */
  pause() {
    if (this.#paused) return false;
    this.#paused = true;
    // Keys held now would make the explorer walk on its own after resuming.
    this.#motion.releaseAll();
    this.emit('paused', {});
    return true;
  }

  /** Ignored while a screen is open. @returns {boolean} whether it changed */
  resume() {
    if (!this.#paused || this.#screens.length) return false;
    this.#paused = false;
    this.#stepIndex = -1;
    this.emit('resumed', {});
    return true;
  }

  /** @returns {boolean} the new paused state */
  togglePause() {
    if (this.#paused) this.resume();
    else this.pause();
    return this.#paused;
  }

  get paused() {
    return this.#paused;
  }

  /**
   * Step mode (only while paused): reveal the next examined cell of the
   * current search trace and emit searchStepped.
   * @returns {object|null} the searchStepped payload, or null when not paused
   */
  stepSearch() {
    if (!this.#paused || this.#screens.length) return null;
    const index = this.#wave.stepForward();
    if (index < 0) return null;
    this.#stepIndex = index;
    const search = this.#search;
    const step = search.trace[index];
    const payload = {
      index,
      total: search.trace.length,
      step,
      x: this.#grid.x(step.cell),
      y: this.#grid.y(step.cell),
      strategy: search.strategy,
      isGoal: step.cell === search.goal,
      isLast: index === search.trace.length - 1,
      found: search.found,
    };
    this.emit('searchStepped', payload);
    return payload;
  }

  // ----------------------------------------------------------------- screens

  /**
   * Open a screen over the current one (see Screen.js). The first screen
   * pauses the game and remembers whether it was already paused.
   * @returns {boolean} false when it is already the top screen
   */
  openScreen(id) {
    if (!isScreen(id)) throw new RangeError(`Unknown screen: ${id}`);
    const previous = this.screen;
    if (id === previous) return false;
    if (!this.#screens.length) this.#pausedBeforeScreens = this.#paused;
    this.endStroke();
    this.#screens.push(id);
    this.pause();
    this.emit('screenChanged', { screen: id, previous });
    return true;
  }

  /**
   * Close the top screen. Closing the last one brings back the pause state
   * from before the first screen opened.
   * @returns {boolean} false when no screen was open
   */
  back() {
    if (!this.#screens.length) return false;
    const previous = this.#screens.pop();
    if (!this.#screens.length && !this.#pausedBeforeScreens) this.resume();
    this.emit('screenChanged', { screen: this.screen, previous });
    return true;
  }

  /**
   * Close every screen and run ("Iniciar"), even from a light pause.
   * @returns {boolean} whether anything changed
   */
  start() {
    const previous = this.#closeScreens();
    const resumed = this.resume();
    if (previous !== null) this.emit('screenChanged', { screen: null, previous });
    return previous !== null || resumed;
  }

  /**
   * "Passo a passo": close every screen and leave the game in a light pause,
   * ready for stepSearch().
   * @returns {boolean} whether anything changed
   */
  enterStepMode() {
    const previous = this.#closeScreens();
    const paused = this.pause();
    if (previous !== null) this.emit('screenChanged', { screen: null, previous });
    return previous !== null || paused;
  }

  /**
   * Replace the whole stack with the title screen, keeping the map, the
   * explorer and the counters as they are.
   * @returns {boolean} false when the title screen was already the only one
   */
  goToTitle() {
    const previous = this.screen;
    if (this.#screens.length === 1 && previous === Screen.TITLE) return false;
    if (!this.#screens.length) this.#pausedBeforeScreens = this.#paused;
    this.endStroke();
    this.#screens = [Screen.TITLE];
    this.pause();
    this.emit('screenChanged', { screen: Screen.TITLE, previous });
    return true;
  }

  /**
   * Run a demo: load its map, apply all of its search settings (one route
   * recompute, on the new map), close every screen and run, even from a
   * light pause. The map is clean and the undo history empty afterwards.
   * @param {string} id a DemoCatalog id
   */
  playDemo(id) {
    const demo = DemoCatalog.get(id);
    this.endStroke();
    for (const [key, value] of Object.entries(demo.settings)) {
      if (this.#settings.set(key, value)) this.emit('settingsChanged', { key, value });
    }
    this.loadMap(demo.map);
    this.start();
    this.emit('demoStarted', { demo: id, scoreboard: this.#scoreboard });
  }

  /** The top screen, or null when none is open. */
  get screen() {
    return this.#screens.at(-1) ?? null;
  }

  // ------------------------------------------------------- creative painting

  /**
   * Start a brush stroke at `cell` and paint its first footprint, with the
   * current brush size. The first cell decides the terrain for the whole
   * stroke. Ignored outside creative mode.
   * @param {string} tool a PaintTool id (usually the `tool` setting)
   * @param {number} cell
   * @returns {boolean} whether a stroke started
   */
  beginStroke(tool, cell) {
    this.endStroke();
    if (!this.#settings.get('creative') || this.#screens.length || !this.#inGrid(cell)) return false;
    if (!Tool.paints(tool)) return false;
    this.#stroke =new PaintStroke(this.#grid, tool, cell, this.#settings.get('brushSize'));
    this.paintStroke(cell);
    return true;
  }

  /**
   * Continue the stroke over one cell or a list of cells. The explorer's and
   * the flag's cells are never painted. The route is recomputed once per call.
   * @param {number|number[]} cells brush centres
   * @returns {number[]} cells whose terrain changed
   */
  paintStroke(cells) {
    if (!this.#stroke) return [];
    const centres = (Array.isArray(cells) ? cells : [cells]).filter((cell) => this.#inGrid(cell));
    const changed = this.#stroke.paint(centres, (cell) => this.#isOccupied(cell));
    if (changed.length) this.#mapEdited('painted', { cells: changed, terrain: this.#stroke.terrain }, 'paint');
    return changed;
  }

  /**
   * Finish the stroke in progress. A stroke that changed something becomes
   * one undo entry.
   * @returns {{tool: string, terrain: number, before: Map<number, number>}|null}
   *   the finished stroke (terrain of each touched cell before it), or null
   */
  endStroke() {
    const stroke = this.#stroke;
    this.#stroke = null;
    if (!stroke) return null;
    const before = stroke.before;
    if (before.size) {
      const cells = new Map([...before].map(([cell, terrain]) => [cell, { before: terrain, after: stroke.terrain }]));
      this.#history.record({ cells, flag: null });
    }
    return { tool: stroke.tool, terrain: stroke.terrain, before };
  }

  /**
   * Turn every cell back to grass.
   * @returns {number[]} cells that changed
   */
  clearMap() {
    this.endStroke();
    if (this.#screens.length) return [];
    const changed = [];
    const edit = { cells: new Map(), flag: null };
    for (let cell = 0; cell < this.#grid.size; cell++) {
      if (this.#grid.get(cell) === Terrain.GRASS) continue;
      edit.cells.set(cell, { before: this.#grid.get(cell), after: Terrain.GRASS });
      this.#grid.set(cell, Terrain.GRASS);
      changed.push(cell);
    }
    if (changed.length) {
      this.#history.record(edit);
      this.#mapEdited('mapCleared', { cells: changed }, 'clear');
    }
    return changed;
  }

  // ------------------------------------------------------------ undo / redo

  /**
   * Revert the last map edit (stroke, clear map or flag move) and recompute
   * the route once. Ends a stroke in progress first.
   * @returns {boolean} whether there was something to undo
   */
  undo() {
    this.endStroke();
    if (this.#screens.length) return false;
    const edit = this.#history.undo();
    if (!edit) return false;
    this.#replay(edit, 'before', 'undone', 'undo');
    return true;
  }

  /**
   * Apply again the last undone edit and recompute the route once.
   * @returns {boolean} whether there was something to redo
   */
  redo() {
    this.endStroke();
    if (this.#screens.length) return false;
    const edit = this.#history.redo();
    if (!edit) return false;
    this.#replay(edit, 'after', 'redone', 'redo');
    return true;
  }

  // -------------------------------------------------------------- move flag

  /**
   * Whether the flag may stand on `cell`: a walkable cell of the map that is
   * not the explorer's (nor the one it is walking into).
   */
  canPlaceFlag(cell) {
    return this.#inGrid(cell) && this.#grid.isWalkable(cell) && cell !== this.#motion.cell && cell !== this.#motion.target;
  }

  /**
   * Move the flag to `cell` (creative mode only) as one undo entry, emit
   * flagMoved and recompute the route.
   * @returns {boolean} whether the flag moved
   */
  moveFlag(cell) {
    if (!this.#settings.get('creative') || this.#screens.length || cell === this.#flag || !this.canPlaceFlag(cell)) return false;
    this.endStroke();
    const from = this.#flag;
    this.#flag = cell;
    this.#history.record({ cells: new Map(), flag: { before: from, after: cell } });
    this.#mapEdited('flagMoved', { from, to: cell }, 'flag');
    return true;
  }

  // -------------------------------------------------------------- magnifier

  /**
   * Magnifier: inspect `cell` in the current search (or stop with -1) and
   * emit cellInspected. While a cell is inspected, every recompute that
   * changes its numbers emits cellInspected again.
   * @returns {{cell: number, x: number, y: number, terrain: number, key: string, walkable: boolean,
   *   reached: boolean, examined: boolean, g: number|null, h: number, f: number|null, strategy: string}|null}
   *   g and f are null when the search has not reached the cell; x and y are 0-based
   */
  inspectCell(cell) {
    this.#inspected = this.#inGrid(cell) ? cell : -1;
    this.#inspection = this.#inspected < 0 ? null : this.#inspect(this.#inspected);
    if (this.#inspection) this.emit('cellInspected', this.#inspection);
    return this.#inspection;
  }

  // ----------------------------------------------------------------- queries

  /**
   * JSON-safe copy of what should survive a page reload: the map (preset id,
   * size, terrain, explorer cell, flag cell, whether it was edited) and the
   * captured flags count. Pass it back as the `state` option of a new Game.
   * Settings are saved separately (snapshot().settings).
   */
  exportState() {
    return SavedGame.write({
      id: this.#mapId,
      grid: this.#grid,
      explorer: this.#motion.cell,
      flag: this.#flag,
      dirty: this.#mapDirty,
      flagsCaptured: this.#flagsCaptured,
    });
  }

  /**
   * Read-only view of the game state for adapters. The grid and search
   * result are shared references: never mutate them.
   */
  snapshot() {
    const search = this.#search;
    return {
      time: this.#time,
      map: this.#mapId,
      cols: this.#grid.cols,
      rows: this.#grid.rows,
      grid: this.#grid,
      player: {
        cell: this.#motion.cell,
        target: this.#motion.target,
        progress: this.#motion.progress,
        moving: this.#motion.moving,
      },
      flag: this.#flag,
      flagsCaptured: this.#flagsCaptured,
      route: { found: search.found, path: search.path, cost: search.cost },
      search,
      settings: this.#settings.toJSON(),
      // How far the animated replay of search.trace has got: steps [0, wave.step) are painted.
      wave: this.#wave.toJSON(),
      // Size of the current search: open list and examined cells at its end, route cost (null without a route).
      // In step mode, open list and examined cells are those of the current step.
      counters: {
        open: (this.#stepIndex < 0 ? search.trace.at(-1) : search.trace[this.#stepIndex])?.openSize ?? 0,
        visited: this.#stepIndex < 0 ? search.visitedCount : search.trace[this.#stepIndex].closedSize,
        cost: search.found ? search.cost : null,
      },
      narrator: this.#narrator.toJSON(),
      // Mini scoreboard: {astar, dijkstra, greedy} → {visited, cost (null without a route), found},
      // all run on the current map, start and goal with the current search options.
      scoreboard: this.#scoreboard,
      paused: this.#paused,
      // Top open screen (see Screen.js), or null while playing or in a light pause.
      screen: this.screen,
      // Step mode: the trace step revealed by the last stepSearch() (null outside step mode).
      searchStep:
        this.#stepIndex < 0
          ? null
          : { index: this.#stepIndex, total: search.trace.length, cell: search.trace[this.#stepIndex].cell, step: search.trace[this.#stepIndex] },
      // True once the player edited the map since the last map load.
      mapDirty: this.#mapDirty,
      // Whether undo() / redo() would do something.
      canUndo: this.#history.canUndo,
      canRedo: this.#history.canRedo,
      // Magnifier: the inspected cell and its numbers in the current search (null when none).
      inspected: this.#inspection,
    };
  }

  // ---------------------------------------------------------------- internal

  /** Setting keys that are play commands (the creative hotbar), ignored while a screen is open. */
  static #PLAY_SETTING_KEYS = Object.freeze(['tool', 'brushSize']);

  /** Empty the screen stack without events. @returns {string|null} the screen that was on top */
  #closeScreens() {
    const previous = this.screen;
    this.#screens = [];
    return previous;
  }

  #install({ grid, start, goal }, mapId) {
    if (!grid.isWalkable(start) || !grid.isWalkable(goal)) throw new RangeError('Explorer and flag must stand on walkable cells');
    this.#grid = grid;
    this.#flag = goal;
    this.#mapId = mapId;
    this.#motion.releaseAll();
    this.#motion.teleport(start);
    this.#search = null;
    this.#stroke = null;
    this.#mapDirty = false;
    this.#history.clear();
    this.#inspected = -1;
    this.#inspection = null;
    this.#recomputeRoute('map');
    this.emit('mapLoaded', { map: mapId });
  }

  #inGrid(cell) {
    return Number.isInteger(cell) && cell >= 0 && cell < this.#grid.size;
  }

  /** Cells the brush may not paint: under the explorer (or where it is heading) and the flag. */
  #isOccupied(cell) {
    return cell === this.#motion.cell || cell === this.#motion.target || cell === this.#flag;
  }

  #mapEdited(event, payload, reason) {
    this.#mapDirty = true;
    this.emit(event, payload);
    this.#recomputeRoute(reason);
  }

  /** Emit enteredTerrain when the explorer arrives on a different terrain. */
  #emitTerrainChange(from, to) {
    const terrain = this.#grid.get(to);
    if (terrain === this.#grid.get(from)) return;
    const { key, cost } = TerrainCatalog.info(terrain);
    this.emit('enteredTerrain', { cell: to, terrain, key, cost });
  }

  #recomputeRoute(reason, setting = null) {
    const previous = this.#search;
    const options = this.#settings.searchOptions();
    const search = Pathfinder.search(this.#grid, this.#motion.cell, this.#flag, options);
    this.#search = search;
    this.#scoreboard = Scoreboard.compare(this.#grid, this.#motion.cell, this.#flag, options, search);
    this.#wave.restart(search.trace.length);
    this.#stepIndex = -1;
    const route = { found: search.found, path: search.path, cost: search.cost };
    if (!previous || !Game.#samePath(previous.path, search.path) || previous.found !== search.found) {
      this.emit('routeChanged', {
        route,
        previous: previous ? { found: previous.found, path: previous.path, cost: previous.cost } : null,
        reason,
        // True when the explorer just stepped along the old route and the rest of it still holds.
        followsPrevious: Boolean(previous && search.found && previous.found && Game.#isTail(search.path, previous.path)),
      });
    }
    if (!search.found) this.emit('noPath', { reason });
    this.emit('scoreboardUpdated', {
      reason,
      setting,
      initial: !previous,
      strategy: search.strategy,
      heuristic: search.heuristic.name,
      options,
      minCost: this.#grid.minCost(),
      previousCost: previous?.found ? previous.cost : null,
      scoreboard: this.#scoreboard,
    });
    if (this.#inspected >= 0) this.#refreshInspection();
  }

  /**
   * Revert (side 'before') or reapply (side 'after') a history entry. The
   * explorer and flag captures move outside the history, so a wall is never
   * put back under them, and the flag only moves back when it is still
   * where the action left it.
   */
  #replay(edit, side, event, reason) {
    const cells = [];
    for (const [cell, values] of edit.cells) {
      const terrain = values[side];
      if (this.#grid.get(cell) === terrain) continue;
      if (!TerrainCatalog.isWalkable(terrain) && this.#isOccupied(cell)) continue;
      this.#grid.set(cell, terrain);
      cells.push(cell);
    }
    let flag = null;
    if (edit.flag) {
      const from = side === 'before' ? edit.flag.after : edit.flag.before;
      const to = edit.flag[side];
      if (this.#flag === from && this.canPlaceFlag(to)) {
        this.#flag = to;
        flag = { from, to };
      }
    }
    this.#mapDirty = !this.#history.atOrigin;
    this.emit(event, { cells, flag });
    this.#recomputeRoute(reason);
  }

  /** Magnifier numbers of `cell` in the current search. */
  #inspect(cell) {
    const grid = this.#grid;
    const search = this.#search;
    const terrain = grid.get(cell);
    const walkable = grid.isWalkable(cell);
    const g = search.gScore[cell];
    const reached = walkable && Number.isFinite(g);
    const h = search.heuristic.estimate(grid, cell, search.goal);
    return {
      cell,
      x: grid.x(cell),
      y: grid.y(cell),
      terrain,
      key: TerrainCatalog.info(terrain).key,
      walkable,
      reached,
      examined: reached && search.trace.some((step) => step.cell === cell),
      g: reached ? g : null,
      h,
      f: reached ? g + h : null,
      strategy: search.strategy,
    };
  }

  /** After a recompute: refresh the inspected cell and announce it if its numbers changed. */
  #refreshInspection() {
    const previous = this.#inspection;
    const next = this.#inspect(this.#inspected);
    this.#inspection = next;
    if (!previous || Object.keys(next).some((key) => next[key] !== previous[key])) this.emit('cellInspected', next);
  }

  /** The explorer reached the flag: count it, respawn the flag far away and route to it. */
  #captureFlag() {
    const cell = this.#flag;
    this.#flagsCaptured++;
    this.#flag = this.#flagSpawner.pick(this.#grid, cell, { diagonal: this.#settings.get('diagonal') });
    this.#recomputeRoute('flagCaptured');
    const search = this.#search;
    this.emit('flagCaptured', {
      cell,
      count: this.#flagsCaptured,
      next: this.#flag,
      route: { found: search.found, path: search.path, cost: search.cost },
    });
  }

  static #samePath(a, b) {
    return a.length === b.length && a.every((cell, i) => cell === b[i]);
  }

  /** Whether `tail` is a suffix of `path`. */
  static #isTail(tail, path) {
    const offset = path.length - tail.length;
    return offset >= 0 && tail.every((cell, i) => cell === path[offset + i]);
  }
}
