import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Pathfinder } from '../src/core/Pathfinder.js';
import { NumberFormat } from '../src/i18n/NumberFormat.js';
import { STRINGS } from '../src/i18n/strings.js';
import { GUIDE_FIGURES } from '../src/ui/guide/GuideFigures.js';
import { parseMap } from './helpers.js';

/**
 * The mini grids of the algorithm guide are static data. These checks rerun
 * every one of them through Pathfinder.search, so each mark, route and
 * number the player reads is what the game really does.
 */

/** Numbers are compared the way the player reads them (PT-BR, one decimal). */
const shown = (value) => NumberFormat.decimal(value);

/** The search of a panel, with the state after `steps` examined cells. */
function run(panel, override = {}) {
  const { grid, start, goal } = parseMap(panel.map);
  const options = { ...panel.search, ...override };
  const result = Pathfinder.search(grid, start, goal, options);
  const steps = override.steps ?? panel.steps ?? result.trace.length;
  const examined = result.trace.slice(0, steps);
  const closed = new Map(examined.map((step) => [step.cell, step.g]));
  // g of the cells waiting in the queue at that moment: the cheapest way in from an examined cell.
  const queued = new Map([[start, 0]]);
  for (const step of examined) {
    for (const { index, cost } of grid.neighbors(step.cell, { diagonal: Boolean(options.diagonal) })) {
      if (closed.has(index)) continue;
      const g = step.g + cost;
      if (!queued.has(index) || g < queued.get(index)) queued.set(index, g);
    }
  }
  for (const cell of closed.keys()) queued.delete(cell);
  const next = panel.steps !== undefined ? result.trace[steps] : undefined;
  return { grid, start, goal, result, steps, closed, queued, next };
}

const FACTS = Object.freeze({
  cost: ({ result }) => result.cost,
  visited: ({ result }) => result.visitedCount,
  examined: ({ steps }) => steps,
  queueSize: ({ result, steps }) => result.trace[steps - 1].openSize,
  nextG: ({ next }) => next.g,
  nextH: ({ next }) => next.h,
  nextF: ({ next }) => next.f,
  hStart: ({ grid, start, goal, result }) => result.heuristic.estimate(grid, start, goal),
  gAt: ({ grid, result }, [x, y]) => result.gScore[grid.index(x, y)],
});

for (const [id, figure] of Object.entries(GUIDE_FIGURES)) {
  describe(`guide figure ${id}`, () => {
    figure.panels.forEach((panel, i) => {
      if (panel.marks) {
        it(`panel ${i}: examined, queued and next cells match the search`, () => {
          const { grid, closed, queued, next } = run(panel);
          const expected = panel.map.map((line, y) =>
            [...line]
              .map((_, x) => {
                const cell = grid.index(x, y);
                if (closed.has(cell)) return 'v';
                if (next && cell === next.cell) return 'n';
                return queued.has(cell) ? 'o' : '.';
              })
              .join(''),
          );
          assert.deepEqual(panel.marks, expected);
        });
      }

      if (panel.route) {
        it(`panel ${i}: the route is the path the search found`, () => {
          const { grid, result } = run(panel);
          assert.equal(result.found, true);
          assert.deepEqual(
            panel.route,
            result.path.map((cell) => [grid.x(cell), grid.y(cell)]),
          );
        });
      }

      if (panel.labels) {
        it(`panel ${i}: g, h and f of the labelled cells`, () => {
          const { grid, goal, result, closed, queued } = run(panel);
          for (const { at: [x, y], g, h, f } of panel.labels) {
            const cell = grid.index(x, y);
            const actualG = queued.get(cell) ?? closed.get(cell);
            assert.notEqual(actualG, undefined, `(${x}, ${y}) was never reached`);
            const actualH = result.heuristic.estimate(grid, cell, goal);
            if (g !== undefined) assert.equal(shown(g), shown(actualG), `g at (${x}, ${y})`);
            if (h !== undefined) assert.equal(shown(h), shown(actualH), `h at (${x}, ${y})`);
            if (f !== undefined) assert.equal(shown(f), shown(actualG + actualH), `f at (${x}, ${y})`);
          }
        });
      }

      if (panel.values) {
        it(`panel ${i}: the ${panel.values.key} written in each cell`, () => {
          const { grid, goal, result, closed } = run(panel);
          panel.values.rows.forEach((row, y) => {
            assert.equal(row.length, grid.cols);
            row.forEach((value, x) => {
              const cell = grid.index(x, y);
              if (panel.values.key === 'h') {
                assert.equal(shown(value), shown(result.heuristic.estimate(grid, cell, goal)), `h at (${x}, ${y})`);
              } else if (value === null) {
                assert.equal(closed.has(cell), false, `(${x}, ${y}) was examined: show its g`);
              } else {
                assert.equal(closed.has(cell), true, `(${x}, ${y}) was not examined`);
                assert.equal(shown(value), shown(closed.get(cell)), `g at (${x}, ${y})`);
              }
            });
          });
        });
      }

      if (panel.blocked) {
        it(`panel ${i}: blocked diagonal steps would cut a wall corner`, () => {
          const { grid, start, result } = run(panel);
          assert.equal(panel.search.diagonal, true);
          const firstStep = result.trace[0];
          assert.equal(firstStep.cell, start);
          for (const [x, y] of panel.blocked) {
            const cell = grid.index(x, y);
            assert.equal(Math.abs(x - grid.x(start)), 1);
            assert.equal(Math.abs(y - grid.y(start)), 1);
            assert.equal(grid.isWalkable(cell), true, `(${x}, ${y}) is a wall, not a blocked step`);
            assert.equal(firstStep.added.includes(cell), false, `(${x}, ${y}) can be reached`);
            const sides = [grid.index(x, grid.y(start)), grid.index(grid.x(start), y)];
            assert.ok(sides.some((side) => !grid.isWalkable(side)), `(${x}, ${y}) has no wall beside the step`);
          }
        });
      }
    });

    if (figure.facts) {
      it('numbers quoted in the caption', () => {
        for (const [name, fact] of Object.entries(figure.facts)) {
          const panel = figure.panels[fact.panel ?? 0];
          const actual = FACTS[fact.of](run(panel, fact.search), fact.at);
          assert.equal(shown(fact.value), shown(actual), `${id}.${name}`);
        }
      });
    }
  });
}

describe('guide figures: captions', () => {
  it('every figure has a caption that quotes only its checked facts', () => {
    for (const [id, figure] of Object.entries(GUIDE_FIGURES)) {
      const text = STRINGS.guide.figures[id];
      assert.ok(text, `no caption for ${id}`);
      if (text.panels) assert.equal(text.panels.length, figure.panels.length, `${id}: one name per panel`);
      const facts = Object.fromEntries(Object.entries(figure.facts ?? {}).map(([name, { value }]) => [name, shown(value)]));
      const caption = text.caption(facts);
      assert.doesNotMatch(caption, /undefined/, `${id}: the caption quotes a number the figure does not check`);
    }
  });
});

describe('guide figures: the lessons they show', () => {
  const cost = (id, panel) => run(GUIDE_FIGURES[id].panels[panel]).result.cost;

  it('greedy pays more than A* in the U wall with the diagonal on', () => {
    assert.ok(cost('greedyTrap', 0) > cost('greedyTrap', 1));
  });

  it('greedy walks across the mud and pays more than A*', () => {
    assert.ok(cost('greedyMud', 0) > cost('greedyMud', 1));
  });

  it('without the adjustment the guess overestimates and A* misses the road', () => {
    const adjusted = run(GUIDE_FIGURES.roadGuess.panels[0]);
    const raw = run(GUIDE_FIGURES.roadGuess.panels[1]);
    assert.ok(raw.result.cost > adjusted.result.cost);
    // The guess at the start exceeds what is really left (the best route cost).
    assert.ok(raw.result.heuristic.estimate(raw.grid, raw.start, raw.goal) > adjusted.result.cost);
  });
});
