import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { MapCatalog } from '../src/core/maps/MapCatalog.js';
import { Pathfinder } from '../src/core/Pathfinder.js';
import { parseMap } from './helpers.js';

const isAdjacentStep = (grid, a, b) => Math.abs(grid.x(a) - grid.x(b)) + Math.abs(grid.y(a) - grid.y(b)) === 1;

describe('Pathfinder.search', () => {
  it('finds the straight route on an open map', () => {
    const { grid, start, goal } = parseMap(['S...G']);
    const result = Pathfinder.search(grid, start, goal);
    assert.equal(result.found, true);
    assert.deepEqual(result.path, [0, 1, 2, 3, 4]);
    assert.equal(result.cost, 4);
  });

  it('walks around walls with the optimal cost', () => {
    const { grid, start, goal } = parseMap([
      '.....',
      '.###.',
      'S#.#G',
      '.....',
    ]);
    const result = Pathfinder.search(grid, start, goal);
    assert.equal(result.found, true);
    assert.equal(result.cost, 6);
    assert.equal(result.path[0], start);
    assert.equal(result.path.at(-1), goal);
    for (let i = 1; i < result.path.length; i++) {
      assert.ok(isAdjacentStep(grid, result.path[i - 1], result.path[i]));
      assert.ok(grid.isWalkable(result.path[i]));
    }
  });

  it('reports no path with an exhaustive trace when the flag is walled in', () => {
    const { grid, start, goal } = parseMap([
      'S..#.',
      '...#G',
      '...#.',
    ]);
    const result = Pathfinder.search(grid, start, goal);
    assert.equal(result.found, false);
    assert.deepEqual(result.path, []);
    assert.equal(result.cost, Infinity);
    assert.equal(result.visitedCount, 9);
    assert.equal(result.trace.length, 9);
  });

  it('finds the optimal route on the U wall map', () => {
    const { grid, start, goal } = MapCatalog.build('u', 29, 17, 1);
    const astar = Pathfinder.search(grid, start, goal, { strategy: 'astar' });
    const dijkstra = Pathfinder.search(grid, start, goal, { strategy: 'dijkstra' });
    assert.equal(astar.found, true);
    assert.equal(astar.cost, dijkstra.cost);
  });

  it('records a trace consistent with the visited count and g/h/f values', () => {
    const { grid, start, goal } = parseMap([
      'S....',
      '.##..',
      '....G',
    ]);
    const result = Pathfinder.search(grid, start, goal);
    assert.equal(result.trace.length, result.visitedCount);
    assert.equal(result.trace[0].cell, start);
    assert.equal(result.trace.at(-1).cell, goal);
    const examined = new Set();
    for (const step of result.trace) {
      assert.ok(!examined.has(step.cell), 'a cell is examined only once');
      examined.add(step.cell);
      assert.equal(step.f, step.g + step.h);
      assert.equal(step.h, result.heuristic.estimate(grid, step.cell, goal));
      assert.equal(step.closedSize, examined.size);
    }
    assert.equal(result.trace.at(-1).g, result.cost);
  });

  it('returns a single-cell path when start is the goal', () => {
    const { grid, start } = parseMap(['S..']);
    const result = Pathfinder.search(grid, start, start);
    assert.equal(result.found, true);
    assert.deepEqual(result.path, [start]);
    assert.equal(result.cost, 0);
  });
});
