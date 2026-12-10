import { NumberFormat } from '../i18n/NumberFormat.js';
import { STRINGS } from '../i18n/strings.js';

const EPS = 1e-9;

/**
 * Narration of the search itself, fed by the Game's scoreboardUpdated event:
 * - a search setting changed: explain the rule of the new strategy, heuristic,
 *   diagonal or guess adjustment, then the recomputed route;
 * - comparisons with the other strategies on the same map: greedy paying more
 *   than A*, and A* missing the best route because the unadjusted guess
 *   overestimates (not admissible).
 * Comparisons are also announced after map edits, once per new situation,
 * but not on every step of the explorer or on flag captures.
 */
export class SearchCommentary {
  /** Key of the last comparison worth a comment, so map edits do not repeat it. */
  #lastComparison = '';

  /**
   * @param {object} payload scoreboardUpdated payload (see Game)
   * @returns {{kind: string, text: string}|null} message to say, or null to stay quiet
   */
  comment({ reason, setting, initial, strategy, heuristic, options, minCost, previousCost, scoreboard }) {
    const comparison = SearchCommentary.#comparison(strategy, options, minCost, scoreboard);
    const lastKey = this.#lastComparison;
    this.#lastComparison = comparison?.key ?? '';

    if (reason === 'settings') {
      const text =
        SearchCommentary.#settingText(setting, { strategy, heuristic, options, minCost }) +
        SearchCommentary.#routeText(scoreboard[strategy], previousCost) +
        (comparison?.text ?? '');
      return { kind: 'route', text: text.trim() };
    }
    if (initial || reason === 'moved' || reason === 'flagCaptured') return null;
    if (!comparison || comparison.key === lastKey) return null;
    return { kind: 'compare', text: comparison.text.trim() };
  }

  static #settingText(setting, { strategy, heuristic, options, minCost }) {
    const t = STRINGS.searchNarration;
    const min = NumberFormat.decimal(minCost);
    switch (setting) {
      case 'strategy':
        return t.strategies[strategy];
      case 'heuristic':
        return t.heuristics[heuristic] + (strategy === 'dijkstra' ? t.heuristicIgnored : '');
      case 'diagonal': {
        const manhattan = options.heuristic === 'manhattan';
        if (options.diagonal) return t.diagonalOn + (manhattan ? t.diagonalOctile : '');
        return t.diagonalOff + (manhattan ? t.diagonalManhattan : '');
      }
      case 'adjustHeuristic':
        if (options.adjustHeuristic) return t.adjustOn({ min });
        return t.adjustOff({ min }) + (minCost >= 1 ? t.adjustOffNoEffect : '');
      default:
        return '';
    }
  }

  static #routeText(entry, previousCost) {
    const t = STRINGS.searchNarration;
    if (!entry.found) return t.noRoute;
    let text = t.newRoute({ cost: NumberFormat.decimal(entry.cost) });
    if (previousCost !== null && Math.abs(previousCost - entry.cost) > EPS) {
      text += STRINGS.narrator.routeWas({ cost: NumberFormat.decimal(previousCost) });
    }
    return text;
  }

  /** @returns {{key: string, text: string}|null} the comparison worth a comment, if any */
  static #comparison(strategy, options, minCost, { astar, dijkstra, greedy }) {
    const t = STRINGS.searchNarration;
    const d = NumberFormat.decimal;
    if (strategy === 'greedy' && greedy.found && astar.found && greedy.cost > astar.cost + EPS) {
      return {
        key: `greedy:${greedy.cost}:${astar.cost}`,
        text: t.greedyCostlier({ greedy: d(greedy.cost), astar: d(astar.cost), diff: d(greedy.cost - astar.cost) }),
      };
    }
    if (strategy === 'astar' && !options.adjustHeuristic && astar.found && dijkstra.found && astar.cost > dijkstra.cost + EPS) {
      return {
        key: `suboptimal:${astar.cost}:${dijkstra.cost}`,
        text: t.suboptimal({ astar: d(astar.cost), best: d(dijkstra.cost), min: d(minCost) }),
      };
    }
    return null;
  }
}
