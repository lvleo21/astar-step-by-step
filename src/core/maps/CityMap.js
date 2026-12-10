import { Grid } from '../Grid.js';
import { Terrain } from '../Terrain.js';
import { MapPreset } from './MapPreset.js';

/**
 * "Cidade": blocks of wall separated by road streets (cost 0.5), with a few
 * grass plazas and alleys cutting through blocks, and a grass boulevard
 * running straight from the explorer (left edge) to the flag (right edge).
 * Going round the boulevard by road is cheaper, but only an admissible guess
 * (h scaled down to the road cost) sees it: with "Palpite sem ajuste" A*
 * walks the boulevard and pays more. Streets run along every edge, so the
 * explorer and the flag are always connected.
 */
export class CityMap extends MapPreset {
  static BLOCK_WIDTH = Object.freeze({ average: 4, min: 2, max: 6 });
  static BLOCK_HEIGHT = Object.freeze({ average: 3, min: 2, max: 4 });
  static PLAZA_CHANCE = 0.2;
  static ALLEY_CHANCE = 0.3;

  constructor() {
    super('city');
  }

  build(cols, rows, rng) {
    const grid = new Grid(cols, rows);
    const streetsX = CityMap.#streets(cols, CityMap.BLOCK_WIDTH, rng);
    const streetsY = CityMap.#streets(rows, CityMap.BLOCK_HEIGHT, rng);

    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        grid.set(grid.index(x, y), streetsX.includes(x) || streetsY.includes(y) ? Terrain.ROAD : Terrain.WALL);
      }
    }

    const blocks = [];
    for (let j = 0; j + 1 < streetsY.length; j++) {
      for (let i = 0; i + 1 < streetsX.length; i++) {
        blocks.push({ x0: streetsX[i] + 1, x1: streetsX[i + 1] - 1, y0: streetsY[j] + 1, y1: streetsY[j + 1] - 1 });
      }
    }
    let plazas = 0;
    for (const block of blocks) {
      const roll = rng.next();
      if (roll < CityMap.PLAZA_CHANCE) {
        CityMap.#fill(grid, block, Terrain.GRASS);
        plazas++;
      } else if (roll < CityMap.PLAZA_CHANCE + CityMap.ALLEY_CHANCE) {
        CityMap.#alley(grid, block, rng);
      }
    }
    // Bigger cities always get at least one plaza.
    if (plazas === 0 && blocks.length >= 4) CityMap.#fill(grid, rng.pick(blocks), Terrain.GRASS);

    // A grass boulevard crosses the city on the row nearest the middle that is
    // not a street. Explorer and flag stand at its two ends, on the edge streets.
    const avenues = [];
    for (let y = 0; y < rows; y++) if (!streetsY.includes(y)) avenues.push(y);
    const boulevard = CityMap.#nearest(avenues, (rows - 1) / 2);
    for (let x = 0; x < cols; x++) {
      if (!streetsX.includes(x)) grid.set(grid.index(x, boulevard), Terrain.GRASS);
    }

    const start = grid.index(0, boulevard);
    const goal = grid.index(cols - 1, boulevard);
    return { grid, start, goal };
  }

  /**
   * Street coordinates along one axis of `length` cells: the first and the
   * last cell are streets, and blocks between them have random sizes.
   */
  static #streets(length, { average, min, max }, rng) {
    let count = Math.max(1, Math.round((length - 1) / (average + 1)));
    while (count > 1 && length - 1 - count < count * min) count--;
    const total = length - 1 - count;
    const sizes = new Array(count).fill(Math.floor(total / count));
    for (let k = 0; k < total % count; k++) sizes[rng.int(count)]++;
    // Shuffle sizes a little so the blocks do not all look the same.
    for (let k = 0; k < count; k++) {
      const a = rng.int(count);
      const b = rng.int(count);
      if (a !== b && sizes[a] > min && sizes[b] < max) {
        sizes[a]--;
        sizes[b]++;
      }
    }
    const streets = [0];
    for (const size of sizes) streets.push(streets.at(-1) + size + 1);
    return streets;
  }

  static #fill(grid, { x0, x1, y0, y1 }, terrain) {
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) grid.set(grid.index(x, y), terrain);
    }
  }

  /** A one-cell grass passage across the block, horizontal or vertical. */
  static #alley(grid, block, rng) {
    const { x0, x1, y0, y1 } = block;
    const width = x1 - x0 + 1;
    const height = y1 - y0 + 1;
    if (width >= 3 && (height < 3 || rng.next() < 0.5)) {
      const x = x0 + 1 + rng.int(width - 2);
      CityMap.#fill(grid, { x0: x, x1: x, y0, y1 }, Terrain.GRASS);
    } else if (height >= 3) {
      const y = y0 + 1 + rng.int(height - 2);
      CityMap.#fill(grid, { x0, x1, y0: y, y1: y }, Terrain.GRASS);
    }
  }

  static #nearest(values, target) {
    return values.reduce((best, value) => (Math.abs(value - target) < Math.abs(best - target) ? value : best));
  }
}
