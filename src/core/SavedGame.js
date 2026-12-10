import { Grid } from './Grid.js';
import { MapCatalog } from './maps/MapCatalog.js';
import { TerrainCatalog } from './Terrain.js';

/**
 * Plain, JSON-safe form of the game state that survives a page reload (see
 * Game.exportState() and the `state` option of the Game), and the checks that
 * turn untrusted saved data back into a map. Anything malformed, from another
 * version or of another grid size is rejected as a whole: the caller then
 * falls back to a ready-made map.
 *
 * Shape: { map: { id, cols, rows, cells, explorer, flag, dirty }, flagsCaptured }
 * - id: ready-made map the drawing started from (keeps the picker highlight and
 *   lets a resize rebuild it); a map without a known preset id is not restored
 * - cells: terrain id of every cell (row by row)
 * - explorer, flag: cell indexes
 * - dirty: whether the player had edited the map
 */
export class SavedGame {
  /**
   * @param {object} state
   * @param {string|null} state.id
   * @param {import('./Grid.js').Grid} state.grid
   * @param {number} state.explorer
   * @param {number} state.flag
   * @param {boolean} state.dirty
   * @param {number} state.flagsCaptured
   */
  static write({ id, grid, explorer, flag, dirty, flagsCaptured }) {
    return {
      map: { id, cols: grid.cols, rows: grid.rows, cells: Array.from(grid.cells()), explorer, flag, dirty },
      flagsCaptured,
    };
  }

  /**
   * The saved map, if it is valid and has exactly `cols` × `rows` cells.
   * @returns {{id: string, grid: Grid, start: number, goal: number, dirty: boolean}|null}
   */
  static readMap(state, cols, rows) {
    const map = SavedGame.#isObject(state) ? state.map : null;
    if (!SavedGame.#isObject(map) || map.cols !== cols || map.rows !== rows) return null;
    if (typeof map.id !== 'string' || !MapCatalog.has(map.id)) return null;
    const terrains = TerrainCatalog.ids();
    if (!Array.isArray(map.cells) || map.cells.length !== cols * rows || !map.cells.every((t) => terrains.includes(t))) return null;
    const grid = new Grid(cols, rows, map.cells);
    const { explorer, flag } = map;
    if (!SavedGame.#isFreeCell(grid, explorer) || !SavedGame.#isFreeCell(grid, flag) || explorer === flag) return null;
    // Unknown dirtiness counts as drawn, so a resize asks before throwing it away.
    return { id: map.id, grid, start: explorer, goal: flag, dirty: map.dirty !== false };
  }

  /** @returns {number|null} the saved count of captured flags, if valid */
  static readFlagsCaptured(state) {
    const count = SavedGame.#isObject(state) ? state.flagsCaptured : null;
    return Number.isSafeInteger(count) && count >= 0 ? count : null;
  }

  static #isObject(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }

  static #isFreeCell(grid, cell) {
    return Number.isInteger(cell) && cell >= 0 && cell < grid.size && grid.isWalkable(cell);
  }
}
