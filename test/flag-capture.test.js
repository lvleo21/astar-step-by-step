import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Game } from '../src/core/Game.js';
import { Pathfinder } from '../src/core/Pathfinder.js';
import { parseMap, recordEvents } from './helpers.js';

function gameFrom(rows, options = {}) {
  const { grid, start, goal } = parseMap(rows);
  return new Game({ grid, start, goal, screen: null, ...options });
}

const DIRECTIONS = { '1,0': 'right', '-1,0': 'left', '0,1': 'down', '0,-1': 'up' };

/** Tap along the current route (grass only, 4 directions) until the flag is captured. */
function walkToFlag(game) {
  const { grid } = game.snapshot();
  const events = recordEvents(game);
  while (events.of('flagCaptured').length === 0) {
    const { route, player } = game.snapshot();
    assert.equal(route.found, true, 'expected a route to the flag');
    const next = route.path[1];
    const direction = DIRECTIONS[`${grid.x(next) - grid.x(player.cell)},${grid.y(next) - grid.y(player.cell)}`];
    game.pressDirection(direction);
    game.releaseDirection(direction);
    game.tick(130);
  }
  return events.of('flagCaptured')[0];
}

const straightLine = (grid, a, b) => Math.hypot(grid.x(a) - grid.x(b), grid.y(a) - grid.y(b));
const diagonalOf = (grid) => Math.hypot(grid.cols - 1, grid.rows - 1);

/** Open field with a wall and a fenced-off pocket the explorer can never reach. */
const FIELD = [
  'S.G...............',
  '..................',
  '.......#..........',
  '.......#.....####.',
  '.......#.....#..#.',
  '.......#.....#..#.',
  '.......#.....####.',
  '..................',
  '..................',
];

describe('Game: capturing the flag', () => {
  it('reaching the flag emits flagCaptured and increments the counter in the snapshot', () => {
    const game = gameFrom(FIELD);
    assert.equal(game.snapshot().flagsCaptured, 0);
    const flag = game.snapshot().flag;
    const captured = walkToFlag(game);
    const snap = game.snapshot();
    assert.equal(captured.cell, flag);
    assert.equal(captured.count, 1);
    assert.equal(captured.next, snap.flag);
    assert.notEqual(snap.flag, flag);
    assert.equal(snap.flagsCaptured, 1);
  });

  it('computes the route to the new flag right away', () => {
    const game = gameFrom(FIELD);
    const events = recordEvents(game);
    const captured = walkToFlag(game);
    const { route, player, flag } = game.snapshot();
    assert.equal(route.found, true);
    assert.equal(route.path[0], player.cell);
    assert.equal(route.path.at(-1), flag);
    assert.deepEqual(captured.route, route);
    assert.equal(events.of('routeChanged').at(-1).reason, 'flagCaptured');
  });

  it('keeps counting on every capture', () => {
    const game = gameFrom(FIELD);
    walkToFlag(game);
    const second = walkToFlag(game);
    assert.equal(second.count, 2);
    assert.equal(game.snapshot().flagsCaptured, 2);
  });

  it('respawns the flag on a reachable cell at least 40% of the map diagonal away', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const game = gameFrom(FIELD, { seed });
      const { cell } = walkToFlag(game);
      const { grid, flag, route } = game.snapshot();
      assert.equal(route.found, true, `seed ${seed}: new flag is unreachable`);
      assert.ok(grid.isWalkable(flag));
      assert.ok(straightLine(grid, cell, flag) >= 0.4 * diagonalOf(grid), `seed ${seed}: flag too close`);
    }
  });

  it('falls back to the farthest reachable cell when none is far enough', () => {
    const game = gameFrom([
      '##########',
      '#SG.######',
      '#.########',
      '#######...',
      '#######...',
      '#######...',
    ]);
    walkToFlag(game);
    const { grid, flag } = game.snapshot();
    // Reachable from the captured flag (2,1): (1,1) and (3,1) at 1, (1,2) at √2.
    assert.equal(flag, grid.index(1, 2));
  });

  it('respawns the flag on the same cell with the same seed', () => {
    const a = gameFrom(FIELD, { seed: 42 });
    const b = gameFrom(FIELD, { seed: 42 });
    assert.equal(walkToFlag(a).next, walkToFlag(b).next);
    assert.equal(walkToFlag(a).next, walkToFlag(b).next);
  });

  it('uses the seed: different seeds spread the flag over several cells', () => {
    const cells = new Set();
    for (let seed = 1; seed <= 20; seed++) cells.add(walkToFlag(gameFrom(FIELD, { seed })).next);
    assert.ok(cells.size > 3, `only ${cells.size} distinct cells`);
  });

  it('favours cells whose route is a detour around obstacles', () => {
    // Cells below the long wall can only be reached through the gap on the right,
    // so their route costs far more than the straight line from the top-left.
    const rows = [
      'S.G.................',
      '....................',
      '##################..',
      '...................#',
      '...................#',
      '....................',
    ];
    let behindWall = 0;
    const runs = 40;
    for (let seed = 1; seed <= runs; seed++) {
      const game = gameFrom(rows, { seed });
      walkToFlag(game);
      const { grid, flag } = game.snapshot();
      if (grid.y(flag) >= 3) behindWall++;
    }
    // Under a uniform draw that region would hold about 58% of the candidates.
    assert.ok(behindWall >= runs * 0.75, `${behindWall}/${runs} spawns behind the wall`);
  });

  it('the narrator celebrates and says the route to the new flag was computed', () => {
    const game = gameFrom(FIELD);
    walkToFlag(game);
    const { narrator, route } = game.snapshot();
    assert.equal(narrator.kind, 'flagCaptured');
    assert.match(narrator.text, /Bandeira capturada/);
    assert.match(narrator.text, /rota/);
    assert.ok(narrator.text.includes(`custo ${String(route.cost).replace('.', ',')}`), narrator.text);
  });
});

describe('Pathfinder.distancesFrom', () => {
  it('matches the optimal search cost for every cell, Infinity when unreachable', () => {
    const { grid, start } = parseMap([
      'S....#..',
      '.###.#..',
      '...#.#..',
      '.#...#.G',
    ]);
    for (const diagonal of [false, true]) {
      const dist = Pathfinder.distancesFrom(grid, start, { diagonal });
      for (let cell = 0; cell < grid.size; cell++) {
        if (!grid.isWalkable(cell)) continue;
        const { found, cost } = Pathfinder.search(grid, start, cell, { strategy: 'dijkstra', diagonal });
        assert.ok(Math.abs(dist[cell] - cost) < 1e-9 || (!found && dist[cell] === Infinity), `cell ${cell}`);
      }
    }
  });
});
