import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { MapCatalog } from '../src/core/maps/MapCatalog.js';
import { Pathfinder } from '../src/core/Pathfinder.js';
import { parseMap } from './helpers.js';

const EPS = 1e-9;

/**
 * Road detour: the straight line along the bottom costs 8 on grass, the road
 * round the top costs 6,5. Unadjusted Manhattan (scale 1) overestimates the
 * road, so A* settles for the grass line.
 */
const ROAD_DETOUR = [
  '=========',
  '=.......=',
  'S.......G',
];

describe('Pathfinder: strategies on the U wall', () => {
  const { grid, start, goal } = MapCatalog.build('u', 29, 17, 1);
  const run = (strategy, options = {}) => Pathfinder.search(grid, start, goal, { strategy, ...options });

  it('greedy pays more than A* (diagonal on: it runs into the U before going round)', () => {
    const astar = run('astar', { diagonal: true });
    const greedy = run('greedy', { diagonal: true });
    assert.equal(greedy.found, true);
    assert.ok(greedy.cost > astar.cost + EPS, `greedy ${greedy.cost} vs A* ${astar.cost}`);
  });

  for (const diagonal of [false, true]) {
    it(`A* and Dijkstra tie on cost and A* examines fewer cells (diagonal ${diagonal ? 'on' : 'off'})`, () => {
      const astar = run('astar', { diagonal });
      const dijkstra = run('dijkstra', { diagonal });
      assert.ok(Math.abs(astar.cost - dijkstra.cost) < EPS);
      assert.ok(astar.visitedCount < dijkstra.visitedCount, `A* ${astar.visitedCount} vs Dijkstra ${dijkstra.visitedCount}`);
    });
  }

  it('greedy is never cheaper than A*', () => {
    for (const diagonal of [false, true]) {
      for (const heuristic of ['manhattan', 'euclidean']) {
        assert.ok(run('greedy', { diagonal, heuristic }).cost >= run('astar', { diagonal, heuristic }).cost - EPS);
      }
    }
  });
});

describe('Pathfinder: tie-break by the lower h', () => {
  it('Dijkstra examines the equal-g neighbour closer to the flag first, even if it entered the queue later', () => {
    // From S the right neighbour (h 5) enters the queue before the left one (h 3); both have g = 1.
    const { grid, start, goal } = parseMap(['G...S.']);
    const { trace } = Pathfinder.search(grid, start, goal, { strategy: 'dijkstra' });
    assert.equal(trace[0].cell, start);
    assert.equal(trace[1].cell, start - 1);
    assert.equal(trace[1].g, trace[2].g);
    assert.ok(trace[1].h < trace[2].h);
  });

  it('A* dives straight to the flag on an open field where every cell has the same f', () => {
    const { grid, start, goal } = parseMap([
      'S....',
      '.....',
      '.....',
      '.....',
      '....G',
    ]);
    const result = Pathfinder.search(grid, start, goal, { strategy: 'astar' });
    assert.equal(result.cost, 8);
    assert.equal(result.visitedCount, result.path.length);
    for (let i = 1; i < result.trace.length; i++) {
      assert.equal(result.trace[i].f, result.trace[0].f);
      assert.ok(result.trace[i].h < result.trace[i - 1].h);
    }
  });
});

describe('Pathfinder: diagonal movement', () => {
  it('a diagonal step costs √2 times the terrain cost', () => {
    const { grid, start, goal } = parseMap([
      'S...',
      '.~..',
      '..~.',
      '...G',
    ]);
    const result = Pathfinder.search(grid, start, goal, { diagonal: true });
    // Straight down the diagonal would cost (5 + 5 + 1)√2 ≈ 15,6; going round the mud costs 2√2 + 2 ≈ 4,8.
    assert.ok(Math.abs(result.cost - (2 * Math.SQRT2 + 2)) < EPS, String(result.cost));
    const open = parseMap(['S...', '....', '....', '...G']);
    const straight = Pathfinder.search(open.grid, open.start, open.goal, { diagonal: true });
    assert.ok(Math.abs(straight.cost - 3 * Math.SQRT2) < EPS);
    assert.equal(straight.path.length, 4);
  });

  it('never cuts the corner of a wall', () => {
    const { grid, start, goal } = parseMap([
      'S#',
      '.G',
    ]);
    const result = Pathfinder.search(grid, start, goal, { diagonal: true });
    assert.deepEqual(result.path, [0, 2, 3]);
    assert.equal(result.cost, 2);
  });

  it('routes around wall corners on a bigger map without a single corner cut', () => {
    const { grid, start, goal } = parseMap([
      'S..#....',
      '.#.#.##.',
      '.#...#..',
      '.####.#.',
      '......#G',
    ]);
    for (const strategy of ['astar', 'dijkstra', 'greedy']) {
      const { found, path } = Pathfinder.search(grid, start, goal, { strategy, diagonal: true });
      assert.equal(found, true);
      for (let i = 1; i < path.length; i++) {
        const dx = grid.x(path[i]) - grid.x(path[i - 1]);
        const dy = grid.y(path[i]) - grid.y(path[i - 1]);
        assert.ok(Math.abs(dx) <= 1 && Math.abs(dy) <= 1);
        if (dx !== 0 && dy !== 0) {
          assert.ok(grid.isWalkable(grid.index(grid.x(path[i - 1]) + dx, grid.y(path[i - 1]))), `${strategy} cut a corner`);
          assert.ok(grid.isWalkable(grid.index(grid.x(path[i - 1]), grid.y(path[i - 1]) + dy)), `${strategy} cut a corner`);
        }
      }
    }
  });
});

describe('Pathfinder: adjusting the guess on maps with roads', () => {
  const { grid, start, goal } = parseMap(ROAD_DETOUR);

  it('without the adjustment the guess overestimates the road and A* is suboptimal', () => {
    const astar = Pathfinder.search(grid, start, goal, { strategy: 'astar', adjustHeuristic: false });
    const dijkstra = Pathfinder.search(grid, start, goal, { strategy: 'dijkstra', adjustHeuristic: false });
    assert.equal(astar.found, true);
    assert.equal(dijkstra.cost, 6.5);
    assert.ok(astar.cost > dijkstra.cost + EPS, `A* ${astar.cost}`);
    // The guess at the start is more than what is really left.
    assert.ok(astar.heuristic.estimate(grid, start, goal) > dijkstra.cost);
  });

  it('with the adjustment (h × cheapest terrain cost) A* finds the optimal route', () => {
    const astar = Pathfinder.search(grid, start, goal, { strategy: 'astar', adjustHeuristic: true });
    assert.equal(astar.cost, 6.5);
    assert.ok(astar.heuristic.estimate(grid, start, goal) <= astar.cost);
  });
});
