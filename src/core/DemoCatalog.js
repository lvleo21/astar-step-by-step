/**
 * Demos (see GLOSSARY.md): a ready-made map paired with the search settings
 * that show one lesson of the algorithm guide in the game ("Ver no jogo").
 * Every demo sets all the search settings, so the lesson shows whatever the
 * player had chosen before; the wave speed and the other settings are kept.
 * Game.playDemo(id) runs one.
 */
const DEMOS = [
  { id: 'astar', map: 'u', settings: { strategy: 'astar', heuristic: 'manhattan', diagonal: false, adjustHeuristic: true } },
  { id: 'dijkstra', map: 'empty', settings: { strategy: 'dijkstra', heuristic: 'manhattan', diagonal: false, adjustHeuristic: true } },
  // In 4 directions greedy ties with A* behind the U wall (many equally short routes): diagonals show the trap's cost.
  { id: 'greedy', map: 'u', settings: { strategy: 'greedy', heuristic: 'manhattan', diagonal: true, adjustHeuristic: true } },
  { id: 'heuristics', map: 'empty', settings: { strategy: 'astar', heuristic: 'euclidean', diagonal: true, adjustHeuristic: true } },
  { id: 'costs', map: 'city', settings: { strategy: 'astar', heuristic: 'manhattan', diagonal: false, adjustHeuristic: false } },
].map((demo) => Object.freeze({ ...demo, settings: Object.freeze(demo.settings) }));

const BY_ID = new Map(DEMOS.map((demo) => [demo.id, demo]));

export const DemoCatalog = Object.freeze({
  /** @returns {string[]} demo ids, in the order of the guide tabs */
  ids() {
    return DEMOS.map((demo) => demo.id);
  },

  has(id) {
    return BY_ID.has(id);
  },

  /**
   * @param {string} id
   * @returns {{id: string, map: string, settings: Readonly<Record<string, string|boolean>>}}
   */
  get(id) {
    const demo = BY_ID.get(id);
    if (!demo) throw new RangeError(`Unknown demo: ${id}`);
    return demo;
  },
});
