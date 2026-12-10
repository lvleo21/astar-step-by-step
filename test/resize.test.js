import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Game } from '../src/core/Game.js';
import { CELL_SIZES } from '../src/core/Settings.js';
import { Terrain } from '../src/core/Terrain.js';
import { parseMap, recordEvents } from './helpers.js';

/** Paint one wall stroke on the first grass cell that is free of explorer and flag. */
function paintSomething(game) {
  const { grid, player, flag } = game.snapshot();
  let cell = 0;
  while (grid.get(cell) !== Terrain.GRASS || cell === player.cell || cell === flag) cell++;
  game.beginStroke('wall', cell);
  game.endStroke();
  return cell;
}

describe('Game: resize', () => {
  it('rebuilds the current ready-made map at the new size, with explorer and flag on valid cells', () => {
    const game = new Game({ cols: 29, rows: 17, map: 'maze' });
    const events = recordEvents(game);
    assert.equal(game.resize(40, 22), true);
    const snap = game.snapshot();
    assert.equal(snap.map, 'maze');
    assert.equal(snap.cols, 40);
    assert.equal(snap.rows, 22);
    assert.equal(snap.grid.size, 40 * 22);
    assert.ok(snap.grid.isWalkable(snap.player.cell));
    assert.ok(snap.grid.isWalkable(snap.flag));
    assert.notEqual(snap.player.cell, snap.flag);
    assert.equal(snap.route.found, true);
    assert.deepEqual(events.of('mapLoaded'), [{ map: 'maze' }]);
  });

  it('gives the same map as loading that preset at the new size', () => {
    const resized = new Game({ cols: 29, rows: 17, map: 'u', seed: 3 });
    resized.resize(20, 12);
    const fresh = new Game({ cols: 20, rows: 12, map: 'u', seed: 3 });
    assert.deepEqual([...resized.snapshot().grid.cells()], [...fresh.snapshot().grid.cells()]);
    assert.equal(resized.snapshot().player.cell, fresh.snapshot().player.cell);
    assert.equal(resized.snapshot().flag, fresh.snapshot().flag);
  });

  it('works for every size the window can ask for, down to the smallest grid', () => {
    const game = new Game({ cols: 29, rows: 17, map: 'city' });
    for (const [cols, rows] of [[8, 6], [64, 36], [23, 18]]) {
      game.resize(cols, rows);
      const snap = game.snapshot();
      assert.equal(snap.cols, cols);
      assert.equal(snap.rows, rows);
      assert.equal(snap.route.found, true, `${cols}x${rows}`);
    }
  });

  it('throws away the drawing and the undo history', () => {
    const game = new Game({ cols: 29, rows: 17, map: 'empty', screen: null, settings: { creative: true } });
    paintSomething(game);
    assert.equal(game.snapshot().canUndo, true);
    game.resize(30, 18);
    const snap = game.snapshot();
    assert.equal(snap.canUndo, false);
    assert.equal(snap.canRedo, false);
    assert.equal(game.undo(), false);
    assert.ok([...snap.grid.cells()].every((terrain) => terrain === Terrain.GRASS));
  });

  it('keeps the settings and the pause state', () => {
    const game = new Game({ cols: 29, rows: 17, settings: { strategy: 'dijkstra', creative: true } });
    game.pause();
    game.resize(20, 12);
    const snap = game.snapshot();
    assert.equal(snap.paused, true);
    assert.equal(snap.settings.strategy, 'dijkstra');
    assert.equal(snap.settings.creative, true);
    assert.equal(snap.search.strategy, 'dijkstra');
  });

  it('a custom map (no preset) cannot be rebuilt and is left as it was', () => {
    const { grid, start, goal } = parseMap(['S...G']);
    const game = new Game({ grid, start, goal });
    assert.equal(game.resize(10, 8), false);
    assert.equal(game.snapshot().cols, 5);
    assert.equal(game.snapshot().rows, 1);
  });

  it('rejects sizes that are not positive integers', () => {
    const game = new Game({ cols: 29, rows: 17 });
    assert.throws(() => game.resize(0, 10), RangeError);
    assert.throws(() => game.resize(10, 2.5), RangeError);
    assert.throws(() => game.resize(Number.NaN, 10), RangeError);
    assert.equal(game.snapshot().cols, 29);
  });
});

describe('Game: dirty map flag', () => {
  it('is false on a fresh map, true after painting and false again after a resize', () => {
    const game = new Game({ cols: 29, rows: 17, map: 'u', screen: null, settings: { creative: true } });
    assert.equal(game.snapshot().mapDirty, false);
    paintSomething(game);
    assert.equal(game.snapshot().mapDirty, true);
    game.resize(25, 15);
    assert.equal(game.snapshot().mapDirty, false);
  });

  it('is true after moving the flag and false after a resize', () => {
    const game = new Game({ cols: 29, rows: 17, map: 'empty', screen: null, settings: { creative: true } });
    const { flag, cols } = game.snapshot();
    assert.equal(game.moveFlag(flag - cols), true);
    assert.equal(game.snapshot().mapDirty, true);
    game.resize(29, 18);
    assert.equal(game.snapshot().mapDirty, false);
  });
});

describe('Settings: cell size', () => {
  it('defaults to 40 px and accepts only the listed sizes', () => {
    const game = new Game({ cols: 29, rows: 17 });
    assert.deepEqual(CELL_SIZES, [32, 40, 52, 64]);
    assert.equal(game.getSetting('cellSize'), 40);
    assert.throws(() => game.setSetting('cellSize', 45), TypeError);
    assert.throws(() => game.setSetting('cellSize', '52'), TypeError);
    assert.equal(game.getSetting('cellSize'), 40);
  });

  it('emits settingsChanged without rebuilding the map (the resize adapter does that)', () => {
    const game = new Game({ cols: 29, rows: 17 });
    const events = recordEvents(game);
    assert.equal(game.setSetting('cellSize', 64), true);
    assert.deepEqual(events.of('settingsChanged'), [{ key: 'cellSize', value: 64 }]);
    assert.equal(events.of('mapLoaded').length, 0);
    assert.equal(events.of('routeChanged').length, 0);
    assert.equal(game.snapshot().settings.cellSize, 64);
    assert.equal(game.setSetting('cellSize', 64), false);
  });

  it('ignores an invalid initial cell size', () => {
    const game = new Game({ cols: 29, rows: 17, settings: { cellSize: 7 } });
    assert.equal(game.getSetting('cellSize'), 40);
  });
});
