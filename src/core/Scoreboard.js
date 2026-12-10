import { Pathfinder } from './Pathfinder.js';
import { STRATEGY_IDS } from './SearchStrategy.js';

/**
 * @typedef {object} ScoreboardEntry
 * @property {number} visited cells the strategy examined
 * @property {number|null} cost route cost (null when it found no route)
 * @property {boolean} found
 */

/**
 * Mini scoreboard: how every strategy fares on the same map, start and goal,
 * with the same heuristic, diagonal and adjustment options. The search the
 * game already ran for the current strategy is reused.
 */
export class Scoreboard {
  /**
   * @param {import('./Grid.js').Grid} grid
   * @param {number} start
   * @param {number} goal
   * @param {import('./Pathfinder.js').SearchOptions} options
   * @param {import('./Pathfinder.js').SearchResult} current search already run for options.strategy
   * @returns {Readonly<Record<string, Readonly<ScoreboardEntry>>>} one entry per strategy id
   */
  static compare(grid, start, goal, options, current) {
    const board = {};
    for (const strategy of STRATEGY_IDS) {
      const result = strategy === current.strategy ? current : Pathfinder.search(grid, start, goal, { ...options, strategy });
      board[strategy] = Object.freeze({
        visited: result.visitedCount,
        cost: result.found ? result.cost : null,
        found: result.found,
      });
    }
    return Object.freeze(board);
  }
}
