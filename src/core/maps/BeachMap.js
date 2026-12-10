import { Grid } from '../Grid.js';
import { Terrain } from '../Terrain.js';
import { MapPreset } from './MapPreset.js';

/**
 * "Praia": a lagoon of shallow water (cost 3) between two sandy beaches
 * (cost 2), with grass inland on both sides. A little off the explorer's row
 * a sandbar juts out from both shores, leaving only a short gap of mud
 * (cost 5): wading straight through the wide water, detouring to cross the
 * bar through the mud or walking around the lagoon on the sand all compete,
 * and A* weighs the terrains to pick the cheapest (which one wins depends on
 * the grid size).
 */
export class BeachMap extends MapPreset {
  /** Share of sand dunes sprinkled over the inland grass. */
  static DUNE_CHANCE = 0.05;

  constructor() {
    super('beach');
  }

  build(cols, rows, rng) {
    const grid = new Grid(cols, rows);
    const land = Math.max(1, Math.floor(cols * 0.18));
    const beach = Math.max(1, Math.round(cols * 0.07));
    const lagoon = Math.max(2, Math.round(cols * 0.3));
    const leftLand = land + Math.floor(Math.max(0, cols - 2 * land - 2 * beach - lagoon) / 2);
    const waterLeft = leftLand + beach;
    const waterRight = waterLeft + lagoon - 1;
    const rightLand = waterRight + beach + 1;
    // The lagoon stops short of the top and bottom edges: sand goes around it.
    const top = Math.max(1, Math.round(rows * 0.12));
    const bottom = rows - 1 - top;
    const barHeight = rows >= 20 ? 2 : 1;
    // The bar sits a little above or below the explorer's row: reaching it is a detour.
    const barOffset = (rng.next() < 0.5 ? -1 : 1) * (Math.max(1, Math.round(rows * 0.12)) + rng.int(2));
    const barTop = Math.min(bottom - barHeight + 1, Math.max(top, (rows >> 1) + barOffset));
    const gap = lagoon >= 5 ? 2 : 1;

    // Shorelines wander by one cell; the inland grass is never touched, and a
    // narrow lagoon only widens so it never closes up.
    const inward = lagoon >= 4 ? 1 : 0;
    let wobbleLeft = 0;
    let wobbleRight = 0;
    for (let y = 0; y < rows; y++) {
      wobbleLeft = BeachMap.#wander(wobbleLeft, -1, inward, rng);
      wobbleRight = BeachMap.#wander(wobbleRight, -inward, 1, rng);
      const left = waterLeft + wobbleLeft;
      const right = waterRight + wobbleRight;
      const onBar = y >= barTop && y < barTop + barHeight;
      const gapLeft = left + Math.floor((right - left + 1 - gap) / 2);
      for (let x = 0; x < cols; x++) {
        const cell = grid.index(x, y);
        if (x < leftLand || x >= rightLand) {
          if (rng.next() < BeachMap.DUNE_CHANCE) grid.set(cell, Terrain.SAND);
        } else if (x < left || x > right || y < top || y > bottom) {
          grid.set(cell, Terrain.SAND);
        } else if (onBar) {
          grid.set(cell, x >= gapLeft && x < gapLeft + gap ? Terrain.MUD : Terrain.SAND);
        } else {
          grid.set(cell, Terrain.WATER);
        }
      }
    }

    const midY = rows >> 1;
    const start = grid.index(leftLand >> 1, midY);
    const goal = grid.index(Math.min(cols - 1, rightLand + ((cols - rightLand) >> 1)), midY);
    grid.set(start, Terrain.GRASS);
    grid.set(goal, Terrain.GRASS);
    return { grid, start, goal };
  }

  /** One step of a random walk kept within [min, max]. */
  static #wander(value, min, max, rng) {
    return Math.max(min, Math.min(max, value + rng.int(3) - 1));
  }
}
