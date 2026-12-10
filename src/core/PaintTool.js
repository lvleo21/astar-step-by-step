import { Terrain } from './Terrain.js';

/**
 * Creative-mode painting tools and brush sizes. Each paint tool lays one
 * terrain; the eraser lays grass. The `key` of a tool names its PT-BR label
 * in the strings module and its swatch colour.
 */
const TERRAIN_OF = Object.freeze({
  wall: Terrain.WALL,
  mud: Terrain.MUD,
  sand: Terrain.SAND,
  water: Terrain.WATER,
  road: Terrain.ROAD,
  eraser: Terrain.GRASS,
});

export const PaintTool = Object.freeze({
  /** Every paint tool id, in hotbar order. */
  IDS: Object.freeze(Object.keys(TERRAIN_OF)),

  /** Brush widths in cells: 1 (single cell) or 3 (3×3 around the cell). */
  BRUSH_SIZES: Object.freeze([1, 3]),

  has(tool) {
    return Object.hasOwn(TERRAIN_OF, tool);
  },

  /** Terrain id laid by `tool`. */
  terrain(tool) {
    if (!this.has(tool)) throw new RangeError(`Unknown paint tool: ${tool}`);
    return TERRAIN_OF[tool];
  },

  /** Whether `tool` toggles a cell back to grass when it already has the tool's terrain. */
  toggles(tool) {
    return this.terrain(tool) !== Terrain.GRASS;
  },
});
