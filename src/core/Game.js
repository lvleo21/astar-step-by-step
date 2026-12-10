import { EventEmitter } from './EventEmitter.js';
import { FlagSpawner } from './FlagSpawner.js';
import { MapCatalog } from './maps/MapCatalog.js';
import { Narrator } from './Narrator.js';
import { Pathfinder } from './Pathfinder.js';
import { PlayerMotion } from './PlayerMotion.js';
import { Random } from './Random.js';
import { SearchWave } from './SearchWave.js';
import { SEARCH_SETTING_KEYS, Settings } from './Settings.js';
import { TerrainCatalog } from './Terrain.js';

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
 */
export class Game extends EventEmitter {
  #grid;
  #flag;
  #motion;
  #settings;
  #search = null;
  #mapId;
  #seed;
  #time = 0;
  #wave;
  #narrator;
  /** Runtime randomness (flag spawns), seeded from the same seed as the presets. */
  #random;
  #flagSpawner;
  #flagsCaptured = 0;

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
   */
  constructor({ cols = 29, rows = 17, seed = 1, map = 'u', grid, start, goal, settings = {}, baseStepMs = 130, waveDurationMs = SearchWave.DEFAULT_DURATION_MS } = {}) {
    super();
    this.#seed = seed;
    this.#random = new Random(seed);
    this.#flagSpawner = new FlagSpawner(this.#random);
    this.#settings = new Settings(settings);
    this.#motion = new PlayerMotion(0, { baseStepMs });
    this.#wave = new SearchWave({ durationMs: waveDurationMs });
    this.#narrator = new Narrator(this);
    if (grid) this.#install({ grid: grid.clone(), start, goal }, null);
    else this.#install(MapCatalog.build(map, cols, rows, seed), map);
  }

  // ---------------------------------------------------------------- commands

  /** @param {'up'|'down'|'left'|'right'} direction */
  pressDirection(direction) {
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
    if (!(dt > 0)) return;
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

  /** Replace the map with a ready-made preset sized like the current grid. */
  loadMap(id, { cols = this.#grid.cols, rows = this.#grid.rows, seed = this.#seed } = {}) {
    this.#seed = seed;
    this.#install(MapCatalog.build(id, cols, rows, seed), id);
  }

  /** @returns {boolean} whether the value changed */
  setSetting(key, value) {
    const changed = this.#settings.set(key, value);
    if (!changed) return false;
    this.emit('settingsChanged', { key, value });
    if (SEARCH_SETTING_KEYS.includes(key)) this.#recomputeRoute('settings');
    return true;
  }

  getSetting(key) {
    return this.#settings.get(key);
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
      counters: {
        open: search.trace.at(-1)?.openSize ?? 0,
        visited: search.visitedCount,
        cost: search.found ? search.cost : null,
      },
      narrator: this.#narrator.toJSON(),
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
    this.#recomputeRoute('map');
    this.emit('mapLoaded', { map: mapId });
  }

  /** Emit enteredTerrain when the explorer arrives on a different terrain. */
  #emitTerrainChange(from, to) {
    const terrain = this.#grid.get(to);
    if (terrain === this.#grid.get(from)) return;
    const { key, cost } = TerrainCatalog.info(terrain);
    this.emit('enteredTerrain', { cell: to, terrain, key, cost });
  }

  #recomputeRoute(reason) {
    const previous = this.#search;
    const search = Pathfinder.search(this.#grid, this.#motion.cell, this.#flag, this.#settings.searchOptions());
    this.#search = search;
    this.#wave.restart(search.trace.length);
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
