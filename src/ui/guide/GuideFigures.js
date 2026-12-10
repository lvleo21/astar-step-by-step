/**
 * Mini grids of the algorithm guide: static snapshots of real searches,
 * drawn by MiniGrid with HTML/CSS. Plain data (no DOM): every mark, route
 * and number below is rechecked against Pathfinder.search by
 * test/guide-figures.test.js, so edit a figure there first.
 *
 * A figure has one or more panels (grids shown side by side) and the facts
 * its caption quotes (STRINGS.guide.figures[id].caption gets them formatted).
 *
 * Panel fields:
 * - map: terrain rows. `.` grass, `#` wall, `~` mud, `:` sand, `w` water,
 *   `=` road, `S` explorer (grass), `G` flag (grass).
 * - search: Pathfinder options the marks and numbers come from.
 * - steps: examined cells at the moment shown (default: the whole search).
 * - marks: rows of `v` examined, `o` in the queue, `n` next to examine, `.` none.
 * - route: the path found, [x, y] from the explorer to the flag.
 * - labels: g / h / f written in single cells, as {at: [x, y], g, h, f}.
 * - values: one number per cell, {key: 'g' | 'h', rows} (null = blank).
 * - blocked: diagonal steps the explorer may not take (they cut a wall corner).
 * - hideGoal: draw no flag (the goal only gives the search somewhere to go).
 * - size: 'large' for cells big enough for g, h and f at once.
 *
 * Fact fields: value, of (cost | visited | examined | queueSize | nextG |
 * nextH | nextF | hStart | gAt), panel (default 0), at (for gAt) and search
 * (options overriding the panel's, e.g. the A* run quoted beside the greedy one).
 */

/** "Muro em U" small enough for the guide: the U opens towards the explorer. */
const U_WALL = Object.freeze([
  '..........',
  '.....###..',
  '.......#..',
  'S......#G.',
  '.......#..',
  '.....###..',
  '..........',
]);

const EMPTY_5X4 = Object.freeze(['S....', '.....', '.....', '....G']);

const ROAD = Object.freeze(['=========', 'S.......G', '.........']);

export const GUIDE_FIGURES = Object.freeze({
  /** "Como a busca funciona": A* after two examined cells, ties on f broken by h, then by queue order. */
  searchStep: {
    panels: [
      {
        map: ['......', '.S.#.G', '...#..', '......'],
        search: { strategy: 'astar' },
        steps: 2,
        size: 'large',
        marks: ['.oo...', 'ovv...', '.on...', '......'],
        labels: [
          { at: [0, 1], g: 1, h: 5, f: 6 },
          { at: [1, 0], g: 1, h: 5, f: 6 },
          { at: [1, 2], g: 1, h: 5, f: 6 },
          { at: [2, 0], g: 2, h: 4, f: 6 },
          { at: [2, 2], g: 2, h: 4, f: 6 },
        ],
      },
    ],
    facts: {
      examined: { of: 'examined', value: 2 },
      queued: { of: 'queueSize', value: 5 },
      f: { of: 'nextF', value: 6 },
      h: { of: 'nextH', value: 4 },
    },
  },

  /** A*: the U wall walking in 4 directions. */
  astarU: {
    panels: [
      {
        map: U_WALL,
        search: { strategy: 'astar' },
        marks: ['ooooo.....', 'vvvvv.....', 'vvvvvvv.o.', 'vvvvvvv.vo', 'vvvvvvv.vo', 'vvvvv...vo', 'oooovvvvvo'],
        route: [[0, 3], [1, 3], [2, 3], [3, 3], [4, 3], [4, 4], [4, 5], [4, 6], [5, 6], [6, 6], [7, 6], [8, 6], [8, 5], [8, 4], [8, 3]],
      },
    ],
    facts: {
      cost: { of: 'cost', value: 14 },
      visited: { of: 'visited', value: 39 },
    },
  },

  /** Dijkstra: g of every examined cell, a wave around one mud cell. */
  dijkstraWave: {
    panels: [
      {
        map: ['.......', '.......', 'S..~..G', '.......', '.......'],
        search: { strategy: 'dijkstra' },
        marks: ['vvvvvvo', 'vvvvvvv', 'vvvvvvv', 'vvvvvvv', 'vvvvvvo'],
        route: [[0, 2], [1, 2], [2, 2], [2, 3], [3, 3], [4, 3], [5, 3], [6, 3], [6, 2]],
        values: {
          key: 'g',
          rows: [
            [2, 3, 4, 5, 6, 7, null],
            [1, 2, 3, 4, 5, 6, 7],
            [0, 1, 2, 7, 6, 7, 8],
            [1, 2, 3, 4, 5, 6, 7],
            [2, 3, 4, 5, 6, 7, null],
          ],
        },
      },
    ],
    facts: {
      cost: { of: 'cost', value: 8 },
      visited: { of: 'visited', value: 33 },
      mudG: { of: 'gAt', at: [3, 2], value: 7 },
    },
  },

  /** Dijkstra in the same U wall as the A* tab. */
  dijkstraU: {
    panels: [
      {
        map: U_WALL,
        search: { strategy: 'dijkstra' },
        marks: ['vvvvvvvvvv', 'vvvvv...vv', 'vvvvvvv.vo', 'vvvvvvv.vo', 'vvvvvvv.vo', 'vvvvv...vv', 'vvvvvvvvvv'],
        route: [[0, 3], [1, 3], [2, 3], [3, 3], [4, 3], [4, 4], [4, 5], [4, 6], [5, 6], [6, 6], [7, 6], [8, 6], [8, 5], [8, 4], [8, 3]],
      },
    ],
    facts: {
      cost: { of: 'cost', value: 14 },
      visited: { of: 'visited', value: 58 },
      astarVisited: { of: 'visited', value: 39, search: { strategy: 'astar' } },
    },
  },

  /** Greedy: the U wall trap, with the diagonal on (greedy first, A* beside it). */
  greedyTrap: {
    panels: [
      {
        map: U_WALL,
        search: { strategy: 'greedy', diagonal: true },
        marks: ['...oo.....', '...ov.....', 'oooovvv.oo', 'vvvvvvv.vo', 'oooovvv.vo', '...ov...vo', '...ovvvvvo'],
        route: [[0, 3], [1, 3], [2, 3], [3, 3], [4, 4], [4, 5], [4, 6], [5, 6], [6, 6], [7, 6], [8, 6], [8, 5], [8, 4], [8, 3]],
      },
      {
        map: U_WALL,
        search: { strategy: 'astar', diagonal: true },
        marks: ['ovvvvvvvo.', 'vvvvv.....', 'vvvvvvv.oo', 'vvvvvvv.vo', 'vvvvvvv.vo', 'vvvvv...vo', 'ovvvvvvvvo'],
        route: [[0, 3], [1, 3], [2, 4], [3, 5], [4, 6], [5, 6], [6, 6], [7, 6], [8, 6], [8, 5], [8, 4], [8, 3]],
      },
    ],
    facts: {
      cost: { of: 'cost', value: 13.4 },
      visited: { of: 'visited', value: 23 },
      astarCost: { of: 'cost', value: 12.2, panel: 1 },
      astarVisited: { of: 'visited', value: 49, panel: 1 },
      // Walking in 4 directions both routes cost the same in this wall.
      straightCost: { of: 'cost', value: 14, search: { diagonal: false } },
      straightAstarCost: { of: 'cost', value: 14, panel: 1, search: { diagonal: false } },
    },
  },

  /** Greedy: straight across the mud (greedy first, A* beside it). */
  greedyMud: {
    panels: [
      {
        map: ['.......', 'S.~~~.G', '.......'],
        search: { strategy: 'greedy' },
        marks: ['ooooooo', 'vvvvvvv', 'ooooooo'],
        route: [[0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [6, 1]],
      },
      {
        map: ['.......', 'S.~~~.G', '.......'],
        search: { strategy: 'astar' },
        marks: ['oo....o', 'vvoooov', 'ovvvvvv'],
        route: [[0, 1], [1, 1], [1, 2], [2, 2], [3, 2], [4, 2], [5, 2], [6, 2], [6, 1]],
      },
    ],
    facts: {
      cost: { of: 'cost', value: 18 },
      astarCost: { of: 'cost', value: 8, panel: 1 },
    },
  },

  /** Heuristics: h of every cell of an empty map, for the three distances. */
  heuristics: {
    panels: [
      {
        map: EMPTY_5X4,
        search: { heuristic: 'manhattan', diagonal: false },
        values: { key: 'h', rows: [[7, 6, 5, 4, 3], [6, 5, 4, 3, 2], [5, 4, 3, 2, 1], [4, 3, 2, 1, 0]] },
      },
      {
        map: EMPTY_5X4,
        search: { heuristic: 'manhattan', diagonal: true },
        values: {
          key: 'h',
          rows: [[5.2, 4.2, 3.8, 3.4, 3], [4.8, 3.8, 2.8, 2.4, 2], [4.4, 3.4, 2.4, 1.4, 1], [4, 3, 2, 1, 0]],
        },
      },
      {
        map: EMPTY_5X4,
        search: { heuristic: 'euclidean' },
        values: {
          key: 'h',
          rows: [[5, 4.2, 3.6, 3.2, 3], [4.5, 3.6, 2.8, 2.2, 2], [4.1, 3.2, 2.2, 1.4, 1], [4, 3, 2, 1, 0]],
        },
      },
    ],
    facts: {
      manhattan: { of: 'hStart', value: 7, panel: 0 },
      octile: { of: 'hStart', value: 5.2, panel: 1 },
      euclidean: { of: 'hStart', value: 5, panel: 2 },
    },
  },

  /** Diagonal steps: cost × √2 and no cutting a wall corner. */
  diagonalSteps: {
    panels: [
      {
        map: ['.#.', '.S.', '..G'],
        search: { diagonal: true },
        steps: 1,
        hideGoal: true,
        size: 'large',
        labels: [
          { at: [0, 1], g: 1 },
          { at: [2, 1], g: 1 },
          { at: [1, 2], g: 1 },
          { at: [0, 2], g: 1.4 },
          { at: [2, 2], g: 1.4 },
        ],
        blocked: [[0, 0], [2, 0]],
      },
    ],
    facts: {
      straight: { of: 'gAt', at: [2, 1], value: 1 },
      diagonal: { of: 'gAt', at: [2, 2], value: 1.4 },
    },
  },

  /** Costs and guess: A* on a map with a road, with and without the adjustment. */
  roadGuess: {
    panels: [
      {
        map: ROAD,
        search: { strategy: 'astar', adjustHeuristic: true },
        marks: ['vvvvvvvvv', 'vvvooooov', 'ooo.....o'],
        route: [[0, 1], [0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [6, 0], [7, 0], [8, 0], [8, 1]],
      },
      {
        map: ROAD,
        search: { strategy: 'astar', adjustHeuristic: false },
        marks: ['ooooooooo', 'vvvvvvvvv', 'ooooooooo'],
        route: [[0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [6, 1], [7, 1], [8, 1]],
      },
    ],
    facts: {
      cost: { of: 'cost', value: 5.5 },
      h: { of: 'hStart', value: 4 },
      rawCost: { of: 'cost', value: 8, panel: 1 },
      rawH: { of: 'hStart', value: 8, panel: 1 },
    },
  },
});
