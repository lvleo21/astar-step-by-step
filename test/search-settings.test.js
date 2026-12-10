import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Game } from '../src/core/Game.js';
import { Pathfinder } from '../src/core/Pathfinder.js';
import { parseMap, recordEvents } from './helpers.js';

function gameFrom(rows, options = {}) {
  const { grid, start, goal } = parseMap(rows);
  return new Game({ grid, start, goal, screen: null, ...options });
}

const EPS = 1e-9;
const ROAD_DETOUR = [
  '=========',
  '=.......=',
  'S.......G',
];
const DETOUR = [
  '.......',
  '.#####.',
  'S#...#G',
  '.......',
];

describe('Game: search settings', () => {
  for (const [key, value] of [
    ['strategy', 'dijkstra'],
    ['heuristic', 'euclidean'],
    ['diagonal', true],
    ['adjustHeuristic', false],
  ]) {
    it(`changing ${key} recomputes the route and emits settingsChanged then routeChanged`, () => {
      const game = gameFrom(ROAD_DETOUR);
      const before = game.snapshot().search;
      const events = recordEvents(game);
      assert.equal(game.setSetting(key, value), true);
      const types = events.all.map(([type]) => type);
      assert.ok(types.includes('settingsChanged'));
      assert.ok(types.indexOf('settingsChanged') < types.indexOf('scoreboardUpdated'));
      assert.deepEqual(events.of('settingsChanged'), [{ key, value }]);
      const { search, settings } = game.snapshot();
      assert.notEqual(search, before, 'a new search ran');
      assert.equal(settings[key], value);
      const { strategy, heuristic, diagonal, adjustHeuristic } = settings;
      const expected = Pathfinder.search(parseMap(ROAD_DETOUR).grid, before.start, before.goal, { strategy, heuristic, diagonal, adjustHeuristic });
      assert.equal(search.visitedCount, expected.visitedCount);
      assert.equal(events.of('scoreboardUpdated')[0].setting, key);
    });
  }

  it('emits routeChanged with reason settings when the route itself changes', () => {
    for (const [key, value] of [
      ['strategy', 'greedy'],
      ['diagonal', true],
      ['adjustHeuristic', false],
    ]) {
      const game = gameFrom(ROAD_DETOUR);
      const events = recordEvents(game);
      game.setSetting(key, value);
      const changes = events.of('routeChanged');
      assert.equal(changes.length, 1, key);
      assert.equal(changes[0].reason, 'settings');
    }
  });

  it('switching the heuristic changes how many cells A* examines', () => {
    const game = gameFrom(DETOUR);
    const manhattan = game.snapshot().search;
    game.setSetting('heuristic', 'euclidean');
    const euclidean = game.snapshot().search;
    assert.equal(euclidean.heuristic.name, 'euclidean');
    assert.equal(manhattan.heuristic.name, 'manhattan');
    assert.equal(euclidean.cost, manhattan.cost);
    game.setSetting('diagonal', true);
    game.setSetting('heuristic', 'manhattan');
    assert.equal(game.snapshot().search.heuristic.name, 'octile');
  });

  it('rejects invalid values without emitting anything', () => {
    const game = gameFrom(DETOUR);
    const events = recordEvents(game);
    assert.throws(() => game.setSetting('strategy', 'bfs'));
    assert.throws(() => game.setSetting('waveDurationMs', -1));
    assert.equal(events.all.length, 0);
  });
});

describe('Game: wave speed setting', () => {
  it('defaults to about 300 ms for the whole trace', () => {
    const game = gameFrom(DETOUR);
    assert.equal(game.getSetting('waveDurationMs'), 300);
    game.tick(299);
    assert.equal(game.snapshot().wave.done, false);
    game.tick(1);
    assert.equal(game.snapshot().wave.done, true);
  });

  it('changing it replays the wave at the new speed without recomputing the route', () => {
    const game = gameFrom(DETOUR);
    const events = recordEvents(game);
    assert.equal(game.setSetting('waveDurationMs', 2000), true);
    assert.deepEqual(events.of('settingsChanged'), [{ key: 'waveDurationMs', value: 2000 }]);
    assert.equal(events.of('scoreboardUpdated').length, 0);
    game.tick(1000);
    const { wave } = game.snapshot();
    assert.equal(wave.step, Math.floor(wave.total / 2));
    game.tick(1000);
    assert.equal(game.snapshot().wave.done, true);
  });

  it('0 shows the whole search at once', () => {
    const game = gameFrom(DETOUR, { settings: { waveDurationMs: 0 } });
    game.tick(1);
    assert.equal(game.snapshot().wave.done, true);
  });
});

describe('Game: mini scoreboard', () => {
  it('reports examined cells, cost and found for the three strategies on the current map', () => {
    const { grid, start, goal } = parseMap(DETOUR);
    const game = new Game({ grid, start, goal });
    const { scoreboard } = game.snapshot();
    assert.deepEqual(Object.keys(scoreboard).sort(), ['astar', 'dijkstra', 'greedy']);
    for (const strategy of ['astar', 'dijkstra', 'greedy']) {
      const expected = Pathfinder.search(grid, start, goal, { strategy });
      assert.deepEqual(scoreboard[strategy], { visited: expected.visitedCount, cost: expected.cost, found: true }, strategy);
    }
    assert.equal(scoreboard.astar.visited, game.snapshot().counters.visited);
  });

  it('uses the same heuristic, diagonal and adjustment as the current search', () => {
    const { grid, start, goal } = parseMap(ROAD_DETOUR);
    const game = new Game({ grid, start, goal, settings: { strategy: 'greedy', adjustHeuristic: false } });
    const { scoreboard } = game.snapshot();
    const astar = Pathfinder.search(grid, start, goal, { strategy: 'astar', adjustHeuristic: false });
    assert.equal(scoreboard.astar.cost, astar.cost);
    assert.equal(scoreboard.astar.cost, 8);
    assert.equal(scoreboard.dijkstra.cost, 6.5);
  });

  it('follows the explorer and the settings', () => {
    const game = gameFrom(['S....', '.....', '....G']);
    const before = game.snapshot().scoreboard;
    game.setSetting('diagonal', true);
    const diagonal = game.snapshot().scoreboard;
    assert.equal(before.dijkstra.cost, 6);
    assert.ok(Math.abs(diagonal.dijkstra.cost - (2 + 2 * Math.SQRT2)) < EPS);
    game.pressDirection('down');
    game.tick(130);
    game.releaseDirection('down');
    const moved = game.snapshot();
    assert.equal(moved.player.cell, 5);
    assert.notEqual(moved.scoreboard, diagonal);
    assert.equal(moved.scoreboard.astar.cost, moved.route.cost);
    assert.ok(Math.abs(moved.scoreboard.dijkstra.cost - (3 + Math.SQRT2)) < EPS);
  });

  it('has null costs when there is no path', () => {
    const game = gameFrom(['S..#.', '...#G']);
    const { scoreboard } = game.snapshot();
    for (const entry of Object.values(scoreboard)) {
      assert.equal(entry.found, false);
      assert.equal(entry.cost, null);
      assert.equal(entry.visited, 6);
    }
  });

  it('on the U wall with the diagonal on, greedy costs more than A* and A* examines fewer cells than Dijkstra', () => {
    const game = new Game({ cols: 29, rows: 17, settings: { diagonal: true } });
    const { astar, dijkstra, greedy } = game.snapshot().scoreboard;
    assert.ok(greedy.cost > astar.cost + EPS);
    assert.ok(Math.abs(astar.cost - dijkstra.cost) < EPS);
    assert.ok(astar.visited < dijkstra.visited);
  });
});

describe('Game: diagonal movement', () => {
  const OPEN = [
    'S....',
    '.....',
    '.....',
    '....G',
  ];

  it('holding W+D walks diagonally when the diagonal is on, taking base × √2', () => {
    const game = gameFrom(OPEN, { settings: { diagonal: true } });
    const events = recordEvents(game);
    game.pressDirection('down');
    game.pressDirection('right');
    game.tick(Math.ceil(130 * Math.SQRT2) - 1);
    assert.equal(game.snapshot().player.cell, 0);
    game.tick(1);
    assert.equal(game.snapshot().player.cell, 6);
    assert.deepEqual(events.of('moved'), [{ from: 0, to: 6 }]);
  });

  it('W+D going up and right', () => {
    const game = gameFrom(['....G', '.....', 'S....'], { settings: { diagonal: true } });
    game.pressDirection('up');
    game.pressDirection('right');
    game.tick(Math.ceil(130 * Math.SQRT2));
    game.releaseAllDirections();
    assert.equal(game.snapshot().player.cell, 6);
  });

  it('with the diagonal off, two held directions follow the last one pressed', () => {
    const game = gameFrom(OPEN);
    game.pressDirection('down');
    game.pressDirection('right');
    game.tick(130);
    assert.equal(game.snapshot().player.cell, 1);
  });

  it('does not cut a wall corner: it falls back to the last pressed direction', () => {
    const game = gameFrom([
      'S#...',
      '.....',
      '....G',
    ], { settings: { diagonal: true } });
    const events = recordEvents(game);
    game.pressDirection('right');
    game.pressDirection('down');
    game.tick(130);
    game.releaseAllDirections();
    assert.equal(game.snapshot().player.cell, 5);
    assert.deepEqual(events.of('moved'), [{ from: 0, to: 5 }]);
  });

  it('bumps when both the diagonal and the fallback are blocked', () => {
    const game = gameFrom([
      'S#...',
      '#....',
      '....G',
    ], { settings: { diagonal: true } });
    const events = recordEvents(game);
    game.pressDirection('right');
    game.pressDirection('down');
    game.tick(500);
    assert.equal(game.snapshot().player.cell, 0);
    assert.equal(events.of('bumped').length, 1);
  });

  it('turning the diagonal on mid-game lets the explorer walk diagonally', () => {
    const game = gameFrom(OPEN);
    game.setSetting('diagonal', true);
    game.pressDirection('right');
    game.pressDirection('down');
    game.tick(Math.ceil(130 * Math.SQRT2));
    game.releaseAllDirections();
    assert.equal(game.snapshot().player.cell, 6);
  });
});
