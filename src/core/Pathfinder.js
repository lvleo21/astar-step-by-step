import { Heuristic } from './Heuristic.js';
import { PriorityQueue } from './PriorityQueue.js';
import { strategyFor } from './SearchStrategy.js';

/** Cell states inside a search. */
export const CellState = Object.freeze({ UNSEEN: 0, OPEN: 1, CLOSED: 2 });

/**
 * @typedef {object} SearchOptions
 * @property {'astar'|'dijkstra'|'greedy'} [strategy]
 * @property {'manhattan'|'euclidean'} [heuristic]
 * @property {boolean} [diagonal]
 * @property {boolean} [adjustHeuristic] scale h by the cheapest terrain cost (keeps it admissible)
 */

/**
 * @typedef {object} TraceStep one examined cell, in the order the search examined them
 * @property {number} cell examined cell index
 * @property {number} g cost so far at the moment it was examined
 * @property {number} h guess of what is left
 * @property {number} f g + h
 * @property {number} priority value that chose it (depends on the strategy)
 * @property {number[]} added neighbours that entered the open list in this step
 * @property {number[]} updated neighbours already open that got a cheaper g
 * @property {number} openSize open-list size after the step
 * @property {number} closedSize examined cells after the step
 */

/**
 * @typedef {object} SearchResult
 * @property {boolean} found
 * @property {number[]} path cell indices from start to goal (empty when not found)
 * @property {number} cost path cost (Infinity when not found)
 * @property {TraceStep[]} trace
 * @property {Float64Array} gScore best known g per cell (Infinity when never reached)
 * @property {number} visitedCount number of examined cells
 * @property {string} strategy
 * @property {Heuristic} heuristic the exact h used (for inspecting any cell)
 * @property {number} start
 * @property {number} goal
 */

/**
 * Pathfinder: runs one complete search and records every step so adapters can
 * replay it (search wave, step-by-step mode, narration).
 */
export class Pathfinder {
  /**
   * @param {import('./Grid.js').Grid} grid
   * @param {number} start
   * @param {number} goal
   * @param {SearchOptions} [options]
   * @returns {SearchResult}
   */
  static search(grid, start, goal, options = {}) {
    const { strategy: strategyId = 'astar', heuristic: kind = 'manhattan', diagonal = false, adjustHeuristic = true } = options;
    const strategy = strategyFor(strategyId);
    const heuristic = new Heuristic({ kind, diagonal, scale: adjustHeuristic ? grid.minCost() : 1 });

    const n = grid.size;
    const gScore = new Float64Array(n).fill(Infinity);
    const parent = new Int32Array(n).fill(-1);
    const state = new Uint8Array(n);
    const open = new PriorityQueue();
    const trace = [];
    let seq = 0;
    let openCount = 0;
    let closedCount = 0;

    const h = (cell) => heuristic.estimate(grid, cell, goal);
    const pushOpen = (cell) => {
      const hc = h(cell);
      open.push({ cell, g: gScore[cell], h: hc, priority: strategy.priority(gScore[cell], hc), seq: seq++ });
    };

    gScore[start] = 0;
    state[start] = CellState.OPEN;
    openCount = 1;
    pushOpen(start);

    let found = false;
    while (open.size > 0) {
      const entry = open.pop();
      const cell = entry.cell;
      // Lazy deletion: skip entries superseded by a cheaper g or already examined.
      if (state[cell] === CellState.CLOSED || entry.g !== gScore[cell]) continue;

      state[cell] = CellState.CLOSED;
      openCount--;
      closedCount++;
      const step = {
        cell,
        g: gScore[cell],
        h: entry.h,
        f: gScore[cell] + entry.h,
        priority: entry.priority,
        added: [],
        updated: [],
        openSize: 0,
        closedSize: closedCount,
      };
      trace.push(step);

      if (cell === goal) {
        step.openSize = openCount;
        found = true;
        break;
      }

      for (const { index: next, cost } of grid.neighbors(cell, { diagonal })) {
        if (state[next] === CellState.CLOSED) continue;
        const candidate = gScore[cell] + cost;
        if (candidate >= gScore[next] - 1e-9) continue;
        gScore[next] = candidate;
        parent[next] = cell;
        if (state[next] === CellState.OPEN) {
          step.updated.push(next);
        } else {
          state[next] = CellState.OPEN;
          openCount++;
          step.added.push(next);
        }
        pushOpen(next);
      }
      step.openSize = openCount;
    }

    const path = [];
    if (found) for (let c = goal; c !== -1; c = parent[c]) path.push(c);
    path.reverse();

    return {
      found,
      path,
      cost: found ? gScore[goal] : Infinity,
      trace,
      gScore,
      visitedCount: closedCount,
      strategy: strategy.id,
      heuristic,
      start,
      goal,
    };
  }

  /**
   * Optimal route cost from `source` to every cell (plain Dijkstra, no trace).
   * Used to reason about the whole map at once, e.g. where the flag can respawn.
   * @param {import('./Grid.js').Grid} grid
   * @param {number} source
   * @param {{diagonal?: boolean}} [options]
   * @returns {Float64Array} cost per cell (Infinity when unreachable)
   */
  static distancesFrom(grid, source, { diagonal = false } = {}) {
    const dist = new Float64Array(grid.size).fill(Infinity);
    const open = new PriorityQueue();
    let seq = 0;
    dist[source] = 0;
    open.push({ cell: source, priority: 0, h: 0, seq: seq++ });
    while (open.size > 0) {
      const { cell, priority } = open.pop();
      if (priority !== dist[cell]) continue;
      for (const { index: next, cost } of grid.neighbors(cell, { diagonal })) {
        const candidate = dist[cell] + cost;
        if (candidate >= dist[next] - 1e-9) continue;
        dist[next] = candidate;
        open.push({ cell: next, priority: candidate, h: 0, seq: seq++ });
      }
    }
    return dist;
  }
}
