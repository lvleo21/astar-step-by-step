import { Pathfinder } from './Pathfinder.js';

/**
 * Decides where the flag reappears after a capture. Candidates are the cells
 * reachable from the explorer whose straight-line distance is at least
 * MIN_DISTANCE_RATIO of the map diagonal. Among them a weighted draw (with the
 * game's seeded Random) favours detours: cells whose optimal route costs much
 * more than the straight line, because of walls or costly terrain. When no
 * cell is far enough, the farthest reachable one is used.
 */
export class FlagSpawner {
  /** Minimum straight-line distance, as a fraction of the map diagonal. */
  static MIN_DISTANCE_RATIO = 0.4;
  /** How strongly the detour ratio (route cost / straight line) is favoured. */
  static DETOUR_EXPONENT = 3;

  #random;

  /** @param {import('./Random.js').Random} random */
  constructor(random) {
    this.#random = random;
  }

  /**
   * @param {import('./Grid.js').Grid} grid
   * @param {number} from explorer cell
   * @param {{diagonal?: boolean}} [options] movement rules for reachability
   * @returns {number} new flag cell (`from` itself only when nothing else is reachable)
   */
  pick(grid, from, { diagonal = false } = {}) {
    const costs = Pathfinder.distancesFrom(grid, from, { diagonal });
    const minDistance = FlagSpawner.MIN_DISTANCE_RATIO * Math.hypot(grid.cols - 1, grid.rows - 1);
    // Route costs are compared with what the straight line would cost on the cheapest terrain.
    const minCost = grid.minCost();
    const candidates = [];
    const weights = [];
    let total = 0;
    let farthest = from;
    let farthestDistance = 0;

    for (let cell = 0; cell < grid.size; cell++) {
      if (cell === from || !Number.isFinite(costs[cell])) continue;
      const distance = Math.hypot(grid.x(cell) - grid.x(from), grid.y(cell) - grid.y(from));
      if (distance > farthestDistance + 1e-9 || (Math.abs(distance - farthestDistance) <= 1e-9 && costs[cell] > costs[farthest])) {
        farthest = cell;
        farthestDistance = distance;
      }
      if (distance < minDistance - 1e-9) continue;
      const detour = costs[cell] / (distance * minCost);
      const weight = detour ** FlagSpawner.DETOUR_EXPONENT;
      candidates.push(cell);
      weights.push(weight);
      total += weight;
    }

    if (candidates.length === 0) return farthest;
    let roll = this.#random.next() * total;
    for (let i = 0; i < candidates.length; i++) {
      roll -= weights[i];
      if (roll < 0) return candidates[i];
    }
    return candidates.at(-1);
  }
}
