import { Grid } from '../Grid.js';
import { Pathfinder } from '../Pathfinder.js';
import { Terrain } from '../Terrain.js';
import { MapPreset } from './MapPreset.js';

/**
 * "Aleatório": patches of every terrain, a few road strips and scattered wall
 * segments, all drawn from the seed. The explorer starts on the left and the
 * flag lands on a reachable cell on the right (a corridor is opened when the
 * walls happen to cut the map in two). The Game gives it a fresh seed on
 * every load, so each click builds a new map.
 */
export class RandomMap extends MapPreset {
  static PATCH_TERRAINS = Object.freeze([Terrain.MUD, Terrain.SAND, Terrain.WATER]);
  /** Map cells per terrain patch and per wall segment. */
  static CELLS_PER_PATCH = 40;
  static CELLS_PER_WALL = 45;

  constructor() {
    super('random');
  }

  get freshSeedOnLoad() {
    return true;
  }

  build(cols, rows, rng) {
    const grid = new Grid(cols, rows);
    const area = cols * rows;

    const patches = Math.max(3, Math.round(area / RandomMap.CELLS_PER_PATCH));
    for (let k = 0; k < patches; k++) {
      RandomMap.#blob(grid, rng.next() * cols, rng.next() * rows, 0.8 + rng.next() * 2.2, rng.pick(RandomMap.PATCH_TERRAINS));
    }

    const roads = Math.max(1, Math.round((cols + rows) / 30));
    for (let k = 0; k < roads; k++) RandomMap.#segment(grid, rng, 0.3 + rng.next() * 0.4, Terrain.ROAD);

    const walls = Math.max(2, Math.round(area / RandomMap.CELLS_PER_WALL));
    for (let k = 0; k < walls; k++) RandomMap.#segment(grid, rng, 0.1 + rng.next() * 0.25, Terrain.WALL);

    // Explorer and flag stay in the middle band of rows, clear of the HUD
    // corners; the explorer below the middle, away from the narrator panel.
    const side = Math.max(2, Math.floor(cols / 4));
    const band = { y0: rows >> 2, y1: rows - (rows >> 2) };
    const startY = (rows >> 1) + rng.int(Math.max(1, band.y1 - (rows >> 1)));
    const start = grid.index(rng.int(side), startY);
    grid.set(start, Terrain.GRASS);
    let goals = RandomMap.#reachableCells(grid, start, cols - side, cols, band);
    if (goals.length === 0) {
      // Walls cut the map in two: open the explorer's row from side to side.
      const y = grid.y(start);
      for (let x = 0; x < cols; x++) {
        const cell = grid.index(x, y);
        if (!grid.isWalkable(cell)) grid.set(cell, Terrain.GRASS);
      }
      goals = RandomMap.#reachableCells(grid, start, cols - side, cols, band);
    }
    const goal = rng.pick(goals);
    grid.set(goal, Terrain.GRASS);
    return { grid, start, goal };
  }

  /** Cells reachable from `from` with a column in [x0, x1) and a row in [y0, y1). */
  static #reachableCells(grid, from, x0, x1, { y0, y1 }) {
    const costs = Pathfinder.distancesFrom(grid, from);
    const cells = [];
    for (let cell = 0; cell < grid.size; cell++) {
      const x = grid.x(cell);
      const y = grid.y(cell);
      if (cell !== from && x >= x0 && x < x1 && y >= y0 && y < y1 && Number.isFinite(costs[cell])) cells.push(cell);
    }
    return cells;
  }

  /** A straight horizontal or vertical run of `terrain`, `ratio` of the map side long. */
  static #segment(grid, rng, ratio, terrain) {
    const horizontal = rng.next() < 0.5;
    const span = horizontal ? grid.cols : grid.rows;
    const length = Math.max(2, Math.round(span * ratio));
    const from = rng.int(Math.max(1, span - length + 1));
    const across = rng.int(horizontal ? grid.rows : grid.cols);
    for (let k = from; k < Math.min(span, from + length); k++) {
      grid.set(horizontal ? grid.index(k, across) : grid.index(across, k), terrain);
    }
  }

  /** Paint a rough disc of `terrain`. */
  static #blob(grid, cx, cy, radius, terrain) {
    const r = Math.ceil(radius);
    for (let y = Math.floor(cy) - r; y <= Math.ceil(cy) + r; y++) {
      for (let x = Math.floor(cx) - r; x <= Math.ceil(cx) + r; x++) {
        if (grid.inBounds(x, y) && Math.hypot(x - cx, y - cy) <= radius) grid.set(grid.index(x, y), terrain);
      }
    }
  }
}
