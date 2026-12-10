import { Grid } from '../Grid.js';
import { MapPreset } from './MapPreset.js';

/** "Vazio": only grass, explorer on the left and flag up on the right. */
export class EmptyMap extends MapPreset {
  constructor() {
    super('empty');
  }

  build(cols, rows) {
    const grid = new Grid(cols, rows);
    const midY = rows >> 1;
    const start = grid.index(Math.min(2, cols - 1), midY);
    const goal = grid.index(Math.max(0, cols - 3), Math.max(1, midY - 3));
    return { grid, start, goal };
  }
}
