import { EventEmitter } from './EventEmitter.js';
import { FlagSpawner } from './FlagSpawner.js';
import { MapCatalog } from './maps/MapCatalog.js';
import { Narrator } from './Narrator.js';
import { PaintStroke } from './PaintStroke.js';
import { Pathfinder } from './Pathfinder.js';
import { PlayerMotion } from './PlayerMotion.js';
import { Random } from './Random.js';
import { Scoreboard } from './Scoreboard.js';
import { SearchWave } from './SearchWave.js';
import { SEARCH_SETTING_KEYS, Settings } from './Settings.js';
import { Terrain, TerrainCatalog } from './Terrain.js';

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
  /** Trace index revealed by the last stepSearch(), -1 outside step mode. */
  #stepIndex = -1;
  /** @type {PaintStroke|null} brush stroke in progress (press → release) */
  #stroke = null;
  /** Whether the player edited the map since the last map load. */
  #mapDirty = false;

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
   */
  constructor({ cols = 29, rows = 17, seed = 1, map = 'u', grid, start, goal, settings = {}, baseStepMs = 130, waveDurationMs = SearchWave.DEFAULT_DURATION_MS } = {}) {
    super();
    this.#seed = seed;
    this.#random = new Random(seed);
    this.#flagSpawner = new FlagSpawner(this.#random);
    this.#settings = new Settings({ waveDurationMs, ...settings });
    this.#motion = new PlayerMotion(0, { baseStepMs });
    this.#wave = new SearchWave({ durationMs: this.#settings.get('waveDurationMs') });
    this.#narrator = new Narrator(this);
    if (grid) this.#install({ grid: grid.clone(), start, goal }, null);
    else this.#install(MapCatalog.build(map, cols, rows, seed), map);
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
    this.#wave.advance(dt);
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

  /** @returns {boolean} whether the value changed */
  setSetting(key, value) {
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

  /** @returns {boolean} whether it changed */
  resume() {
    if (!this.#paused) return false;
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
    if (!this.#paused) return null;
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
    if (!this.#settings.get('creative') || !this.#inGrid(cell)) return false;
    this.#stroke = new PaintStroke(this.#grid, tool, cell, this.#settings.get('brushSize'));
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
   * Finish the stroke in progress.
   * @returns {{tool: string, terrain: number, before: Map<number, number>}|null}
   *   the finished stroke (terrain of each touched cell before it), or null
   */
  endStroke() {
    const stroke = this.#stroke;
    this.#stroke = null;
    return stroke ? { tool: stroke.tool, terrain: stroke.terrain, before: stroke.before } : null;
  }

  /**
   * Turn every cell back to grass.
   * @returns {number[]} cells that changed
   */
  clearMap() {
    this.endStroke();
    const changed = [];
    for (let cell = 0; cell < this.#grid.size; cell++) {
      if (this.#grid.get(cell) === Terrain.GRASS) continue;
      this.#grid.set(cell, Terrain.GRASS);
      changed.push(cell);
    }
    if (changed.length) this.#mapEdited('mapCleared', { cells: changed }, 'clear');
    return changed;
  }

  // ----------------------------------------------------------------- queries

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
      // Step mode: the trace step revealed by the last stepSearch() (null outside step mode).
      searchStep:
        this.#stepIndex < 0
          ? null
          : { index: this.#stepIndex, total: search.trace.length, cell: search.trace[this.#stepIndex].cell, step: search.trace[this.#stepIndex] },
      // True once the player edited the map since the last map load.
      mapDirty: this.#mapDirty,
    };
  }

  // ---------------------------------------------------------------- internal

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
