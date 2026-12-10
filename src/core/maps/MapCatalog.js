import { Random } from '../Random.js';
import { EmptyMap } from './EmptyMap.js';
import { SwampMap } from './SwampMap.js';
import { UWallMap } from './UWallMap.js';

/** Every ready-made map, in the order the settings panel lists them. */
const PRESETS = [new UWallMap(), new SwampMap(), new EmptyMap()];

const BY_ID = new Map(PRESETS.map((preset) => [preset.id, preset]));

export const MapCatalog = Object.freeze({
  /** Smallest grid the presets are designed for. */
  MIN_COLS: 8,
  MIN_ROWS: 6,

  /** @returns {string[]} */
  ids() {
    return PRESETS.map((preset) => preset.id);
  },

  has(id) {
    return BY_ID.has(id);
  },

  /**
   * @param {string} id
   * @param {number} cols
   * @param {number} rows
   * @param {number} seed
   * @returns {import('./MapPreset.js').BuiltMap}
   */
  build(id, cols, rows, seed) {
    const preset = BY_ID.get(id);
    if (!preset) throw new RangeError(`Unknown map preset: ${id}`);
    return preset.build(Math.max(cols, this.MIN_COLS), Math.max(rows, this.MIN_ROWS), new Random(seed));
  },
});
