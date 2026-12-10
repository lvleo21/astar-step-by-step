/**
 * Strategy pattern: the three "ways of searching" differ only in which value
 * orders the open list. Ties are always broken by the lower h, then by
 * insertion order (see Pathfinder).
 */
export class SearchStrategy {
  /** @param {string} id */
  constructor(id) {
    this.id = id;
  }

  /** Whether the strategy looks at h at all (drives the dashed h overlay). */
  get usesHeuristic() {
    return true;
  }

  /** @param {number} _g cost so far @param {number} _h guess of what is left */
  priority(_g, _h) {
    throw new Error('SearchStrategy.priority must be implemented');
  }
}

export class AStarStrategy extends SearchStrategy {
  constructor() {
    super('astar');
  }

  priority(g, h) {
    return g + h;
  }
}

export class DijkstraStrategy extends SearchStrategy {
  constructor() {
    super('dijkstra');
  }

  get usesHeuristic() {
    return false;
  }

  priority(g) {
    return g;
  }
}

export class GreedyStrategy extends SearchStrategy {
  constructor() {
    super('greedy');
  }

  priority(_g, h) {
    return h;
  }
}

const REGISTRY = Object.freeze({
  astar: new AStarStrategy(),
  dijkstra: new DijkstraStrategy(),
  greedy: new GreedyStrategy(),
});

export const STRATEGY_IDS = Object.freeze(Object.keys(REGISTRY));

/** @param {string} id @returns {SearchStrategy} */
export function strategyFor(id) {
  const strategy = REGISTRY[id];
  if (!strategy) throw new RangeError(`Unknown search strategy: ${id}`);
  return strategy;
}
