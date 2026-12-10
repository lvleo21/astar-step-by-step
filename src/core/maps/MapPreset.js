/**
 * @typedef {object} BuiltMap
 * @property {import('../Grid.js').Grid} grid
 * @property {number} start explorer cell
 * @property {number} goal flag cell
 */

/**
 * Base class of a ready-made map. Presets are generated procedurally so they
 * fit any grid size; all randomness comes from the Random passed in.
 */
export class MapPreset {
  /** @param {string} id stable id, also the key of its PT-BR label */
  constructor(id) {
    this.id = id;
  }

  /**
   * Whether loading this preset again should draw a new seed (a different map
   * on every load) instead of reusing the game's seed.
   */
  get freshSeedOnLoad() {
    return false;
  }

  /**
   * @param {number} _cols
   * @param {number} _rows
   * @param {import('../Random.js').Random} _rng
   * @returns {BuiltMap}
   */
  build(_cols, _rows, _rng) {
    throw new Error('MapPreset.build must be implemented');
  }
}
