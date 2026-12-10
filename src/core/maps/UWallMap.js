import { Grid } from '../Grid.js';
import { Terrain } from '../Terrain.js';
import { MapPreset } from './MapPreset.js';

/**
 * "Muro em U": a U-shaped wall opening towards the explorer, with the flag
 * behind it. The greedy search walks straight into the trap.
 */
export class UWallMap extends MapPreset {
  constructor() {
    super('u');
  }

  build(cols, rows) {
    const grid = new Grid(cols, rows);
    const midY = rows >> 1;
    const left = Math.floor(cols * 0.3);
    const right = Math.floor(cols * 0.62);
    const halfHeight = Math.max(1, Math.floor(rows * 0.3));
    for (let y = midY - halfHeight; y <= midY + halfHeight; y++) grid.set(grid.index(right, y), Terrain.WALL);
    for (let x = left; x <= right; x++) {
      grid.set(grid.index(x, midY - halfHeight), Terrain.WALL);
      grid.set(grid.index(x, midY + halfHeight), Terrain.WALL);
    }
    const start = grid.index(Math.min(2, cols - 1), midY);
    const goal = grid.index(Math.max(0, cols - 3), midY);
    grid.set(start, Terrain.GRASS);
    grid.set(goal, Terrain.GRASS);
    return { grid, start, goal };
  }
}
