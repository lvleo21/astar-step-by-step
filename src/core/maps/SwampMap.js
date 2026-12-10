import { Grid } from '../Grid.js';
import { Terrain } from '../Terrain.js';
import { MapPreset } from './MapPreset.js';

/**
 * "Pântano": a wide mud lake with a ragged shore between the explorer and the
 * flag, a few water pools inside it and scattered mud puddles around. Going
 * around the lake is cheaper than wading through it, so the route bends.
 */
export class SwampMap extends MapPreset {
  constructor() {
    super('swamp');
  }

  build(cols, rows, rng) {
    const grid = new Grid(cols, rows);
    const midY = rows >> 1;
    const cx = (cols - 1) / 2;
    const rx = cols * 0.22;
    const ry = rows * 0.36;

    // Lake: an ellipse whose half-width wobbles row by row (random walk).
    let wobble = 0;
    for (let y = 0; y < rows; y++) {
      const dy = (y - midY) / ry;
      if (Math.abs(dy) >= 1) continue;
      wobble = Math.max(-1, Math.min(1, wobble + (rng.next() - 0.5) * 0.9));
      const half = rx * Math.sqrt(1 - dy * dy) + wobble;
      for (let x = 0; x < cols; x++) {
        if (Math.abs(x - cx) <= half) grid.set(grid.index(x, y), Terrain.MUD);
      }
    }

    // Water pools inside the lake.
    const pools = 1 + rng.int(2);
    for (let i = 0; i < pools; i++) {
      const px = cx + (rng.next() - 0.5) * rx;
      const py = midY + (rng.next() - 0.5) * ry;
      this.#blob(grid, px, py, 0.8 + rng.next() * 0.9, Terrain.WATER, (cell) => grid.get(cell) === Terrain.MUD);
    }

    // Puddles of mud (and the odd pond) scattered over the grass.
    const puddles = Math.max(2, Math.round((cols * rows) / 110));
    for (let i = 0; i < puddles; i++) {
      const terrain = rng.next() < 0.3 ? Terrain.WATER : Terrain.MUD;
      this.#blob(grid, rng.int(cols), rng.int(rows), 0.6 + rng.next() * 0.9, terrain, (cell) => grid.get(cell) === Terrain.GRASS);
    }

    const start = grid.index(Math.min(2, cols - 1), midY);
    const goal = grid.index(Math.max(0, cols - 3), midY);
    // Keep a little dry ground around the explorer and the flag.
    for (const cell of [start, goal]) this.#blob(grid, grid.x(cell), grid.y(cell), 1, Terrain.GRASS, () => true);
    return { grid, start, goal };
  }

  /** Paint a rough disc of `terrain` over the cells accepted by `canPaint`. */
  #blob(grid, cx, cy, radius, terrain, canPaint) {
    const r = Math.ceil(radius);
    for (let y = Math.floor(cy) - r; y <= Math.ceil(cy) + r; y++) {
      for (let x = Math.floor(cx) - r; x <= Math.ceil(cx) + r; x++) {
        if (!grid.inBounds(x, y) || Math.hypot(x - cx, y - cy) > radius) continue;
        const cell = grid.index(x, y);
        if (canPaint(cell)) grid.set(cell, terrain);
      }
    }
  }
}
