import { Heuristic } from './Heuristic.js';
import { PaintTool } from './PaintTool.js';
import { STRATEGY_IDS } from './SearchStrategy.js';
import { SearchWave } from './SearchWave.js';

/** Slowest allowed search wave (ms for a whole trace). */
export const MAX_WAVE_DURATION_MS = 10000;
import { Tool } from './Tool.js';

/** Cell sizes the player can pick (target CSS pixels per cell; the grid is fitted to the window). */
export const CELL_SIZES = Object.freeze([32, 40, 52, 64]);

/** Colour themes: follow the system (prefers-color-scheme) or force light / dark. */
export const THEMES = Object.freeze(['system', 'light', 'dark']);

/**
 * Game settings with defaults and validation. Each key declares its default
 * and a validator; unknown keys and invalid values are rejected.
 */
const SCHEMA = Object.freeze({
  strategy: { default: 'astar', valid: (v) => STRATEGY_IDS.includes(v) },
  heuristic: { default: 'manhattan', valid: (v) => Heuristic.KINDS.includes(v) },
  diagonal: { default: false, valid: (v) => typeof v === 'boolean' },
  adjustHeuristic: { default: true, valid: (v) => typeof v === 'boolean' },
  creative: { default: false, valid: (v) => typeof v === 'boolean' },
  tool: { default: 'wall', valid: (v) => Tool.has(v) },
  brushSize: { default: 1, valid: (v) => PaintTool.BRUSH_SIZES.includes(v) },
  // Time the search wave takes to replay a whole trace (0 = instant).
  waveDurationMs: {
    default: SearchWave.DEFAULT_DURATION_MS,
    valid: (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= MAX_WAVE_DURATION_MS,
  },
  // Target cell size in CSS pixels; the resize adapter refits the grid when it changes.
  cellSize: { default: 40, valid: (v) => CELL_SIZES.includes(v) },
  // Colour theme (read by the theme adapter only).
  theme: { default: 'system', valid: (v) => THEMES.includes(v) },
  // Sound (read by the audio adapter only): effects switch and volume, background music switch and volume.
  // Switching effects off keeps their volume, so switching them back on sounds as before.
  sfxEnabled: { default: true, valid: (v) => typeof v === 'boolean' },
  sfxVolume: { default: 0.6, valid: (v) => isUnitVolume(v) },
  musicEnabled: { default: false, valid: (v) => typeof v === 'boolean' },
  musicVolume: { default: 0.4, valid: (v) => isUnitVolume(v) },
});

/** A volume is a finite number between 0 (silent) and 1 (full). */
function isUnitVolume(v) {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1;
}

/** Keys whose change requires recomputing the route. */
export const SEARCH_SETTING_KEYS = Object.freeze(['strategy', 'heuristic', 'diagonal', 'adjustHeuristic']);

export class Settings {
  #values = {};

  /** @param {Record<string, unknown>} [initial] invalid entries are ignored */
  constructor(initial = {}) {
    for (const [key, spec] of Object.entries(SCHEMA)) this.#values[key] = spec.default;
    for (const [key, value] of Object.entries(initial)) {
      if (Settings.isValid(key, value)) this.#values[key] = value;
    }
  }

  static keys() {
    return Object.keys(SCHEMA);
  }

  static isValid(key, value) {
    return Object.hasOwn(SCHEMA, key) && SCHEMA[key].valid(value);
  }

  get(key) {
    if (!Object.hasOwn(SCHEMA, key)) throw new RangeError(`Unknown setting: ${key}`);
    return this.#values[key];
  }

  /** @returns {boolean} whether the value changed */
  set(key, value) {
    if (!Object.hasOwn(SCHEMA, key)) throw new RangeError(`Unknown setting: ${key}`);
    if (!SCHEMA[key].valid(value)) throw new TypeError(`Invalid value for ${key}: ${value}`);
    if (this.#values[key] === value) return false;
    this.#values[key] = value;
    return true;
  }

  /** The subset of settings the Pathfinder understands. */
  searchOptions() {
    const { strategy, heuristic, diagonal, adjustHeuristic } = this.#values;
    return { strategy, heuristic, diagonal, adjustHeuristic };
  }

  toJSON() {
    return { ...this.#values };
  }
}
