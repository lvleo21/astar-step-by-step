import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Game } from '../src/core/Game.js';
import { parseMap, recordEvents } from './helpers.js';

function gameFrom(rows, options = {}) {
  const { grid, start, goal } = parseMap(rows);
  return new Game({ grid, start, goal, screen: null, ...options });
}

describe('Game: movement', () => {
  it('holding a direction on grass for one base step moves exactly one cell', () => {
    const game = gameFrom(['S....G']);
    game.pressDirection('right');
    game.tick(129);
    assert.equal(game.snapshot().player.cell, 0);
    game.tick(1);
    assert.equal(game.snapshot().player.cell, 1);
  });

  it('keeps walking while the key is held and stops after the cell in progress once released', () => {
    const game = gameFrom(['S.....G']);
    game.pressDirection('right');
    game.tick(130 * 3 - 10);
    assert.equal(game.snapshot().player.cell, 2);
    game.releaseDirection('right');
    game.tick(1000);
    assert.equal(game.snapshot().player.cell, 3);
  });

  it('a quick tap still walks one cell', () => {
    const game = gameFrom(['S....G']);
    game.pressDirection('right');
    game.releaseDirection('right');
    game.tick(200);
    assert.equal(game.snapshot().player.cell, 1);
  });

  it('interpolates progress while crossing a cell', () => {
    const game = gameFrom(['S....G']);
    game.pressDirection('right');
    game.tick(65);
    const { player } = game.snapshot();
    assert.equal(player.cell, 0);
    assert.equal(player.target, 1);
    assert.ok(Math.abs(player.progress - 0.5) < 1e-9);
  });

  it('walking into a wall does not move and emits bumped once per press', () => {
    const game = gameFrom(['S#..G']);
    const events = recordEvents(game);
    game.pressDirection('right');
    game.tick(1000);
    assert.equal(game.snapshot().player.cell, 0);
    assert.equal(events.of('bumped').length, 1);
    game.releaseDirection('right');
    game.pressDirection('right');
    game.tick(10);
    assert.equal(events.of('bumped').length, 2);
  });

  it('cannot leave the map', () => {
    const game = gameFrom(['S..G']);
    const events = recordEvents(game);
    game.pressDirection('up');
    game.tick(500);
    assert.equal(game.snapshot().player.cell, 0);
    assert.equal(events.of('bumped').length, 1);
  });

  it('emits moved with the cells it crossed', () => {
    const game = gameFrom(['S....G']);
    const events = recordEvents(game);
    game.pressDirection('right');
    game.tick(260);
    assert.deepEqual(events.of('moved'), [
      { from: 0, to: 1 },
      { from: 1, to: 2 },
    ]);
  });
});

describe('Game: live route', () => {
  it('computes the route to the flag on start', () => {
    const game = gameFrom(['S...G']);
    const { route } = game.snapshot();
    assert.equal(route.found, true);
    assert.deepEqual(route.path, [0, 1, 2, 3, 4]);
  });

  it('recomputes the route from the new cell every time the explorer arrives', () => {
    const game = gameFrom([
      '.....',
      'S...G',
      '.....',
    ]);
    const events = recordEvents(game);
    game.pressDirection('up');
    game.tick(130);
    game.releaseDirection('up');
    const { route, player } = game.snapshot();
    assert.equal(player.cell, 0);
    assert.equal(route.path[0], 0);
    assert.equal(route.path.at(-1), game.snapshot().flag);
    assert.equal(route.cost, 5);
    const changes = events.of('routeChanged');
    assert.equal(changes.length, 1);
    assert.equal(changes[0].reason, 'moved');
    assert.equal(changes[0].followsPrevious, false);
  });

  it('marks route changes that just follow the previous route', () => {
    const game = gameFrom(['S...G']);
    const events = recordEvents(game);
    game.pressDirection('right');
    game.tick(130);
    assert.equal(events.of('routeChanged')[0].followsPrevious, true);
  });

  it('emits noPath when the flag cannot be reached, and the explorer can still walk', () => {
    const game = gameFrom([
      'S..#.',
      '...#G',
    ]);
    assert.equal(game.snapshot().route.found, false);
    const events = recordEvents(game);
    game.pressDirection('right');
    game.tick(130);
    assert.equal(game.snapshot().player.cell, 1);
    assert.equal(events.of('noPath').length, 1);
  });

  it('starts on the U wall map with a route by default', () => {
    const game = new Game({ cols: 29, rows: 17 });
    const snap = game.snapshot();
    assert.equal(snap.map, 'u');
    assert.equal(snap.cols, 29);
    assert.equal(snap.rows, 17);
    assert.equal(snap.route.found, true);
  });

  it('recomputes the route when a search setting changes', () => {
    const game = new Game({ cols: 29, rows: 17 });
    const events = recordEvents(game);
    assert.equal(game.setSetting('strategy', 'greedy'), true);
    assert.equal(game.snapshot().search.strategy, 'greedy');
    assert.equal(events.of('settingsChanged').length, 1);
    assert.equal(game.setSetting('strategy', 'greedy'), false);
  });
});
