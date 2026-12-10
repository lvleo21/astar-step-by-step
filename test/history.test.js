import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Game } from '../src/core/Game.js';
import { Terrain } from '../src/core/Terrain.js';
import { parseMap, recordEvents } from './helpers.js';

function creativeGame(rows, settings = {}) {
  const { grid, start, goal } = parseMap(rows);
  return new Game({ grid, start, goal, screen: null, settings: { creative: true, ...settings } });
}

/** Terrain of every cell, as ASCII rows (S/G drawn as grass). */
function terrainRows(game) {
  const { grid, cols, rows } = game.snapshot();
  const chars = { [Terrain.GRASS]: '.', [Terrain.WALL]: '#', [Terrain.MUD]: '~', [Terrain.SAND]: ':', [Terrain.WATER]: 'w', [Terrain.ROAD]: '=' };
  return Array.from({ length: rows }, (_, y) => Array.from({ length: cols }, (_, x) => chars[grid.get(y * cols + x)]).join(''));
}

function stroke(game, tool, cells) {
  game.beginStroke(tool, cells[0]);
  game.paintStroke(cells.slice(1));
  game.endStroke();
}

describe('Game: undo and redo', () => {
  it('starts with nothing to undo or redo', () => {
    const game = creativeGame(['S...G']);
    const snap = game.snapshot();
    assert.equal(snap.canUndo, false);
    assert.equal(snap.canRedo, false);
    assert.equal(game.undo(), false);
    assert.equal(game.redo(), false);
  });

  it('a whole stroke is one undo entry; undo and redo restore the terrain', () => {
    const game = creativeGame([
      '.....',
      'S...G',
      '.....',
    ]);
    stroke(game, 'wall', [2, 7, 12]);
    assert.deepEqual(terrainRows(game), ['..#..', 'S.#.G'.replace(/[SG]/g, '.'), '..#..']);
    assert.equal(game.snapshot().route.found, false);
    assert.equal(game.snapshot().canUndo, true);

    const events = recordEvents(game);
    assert.equal(game.undo(), true);
    assert.deepEqual(terrainRows(game), ['.....', '.....', '.....']);
    assert.equal(game.snapshot().canUndo, false);
    assert.equal(game.snapshot().canRedo, true);
    assert.deepEqual(events.of('undone'), [{ cells: [2, 7, 12], flag: null }]);
    const changes = events.of('routeChanged');
    assert.equal(changes.length, 1);
    assert.equal(changes[0].reason, 'undo');
    assert.equal(game.snapshot().route.found, true);

    events.clear();
    assert.equal(game.redo(), true);
    assert.deepEqual(terrainRows(game), ['..#..', '..#..', '..#..']);
    assert.deepEqual(events.of('redone'), [{ cells: [2, 7, 12], flag: null }]);
    assert.equal(events.of('routeChanged')[0].reason, 'redo');
    assert.equal(game.snapshot().route.found, false);
    assert.equal(game.snapshot().canRedo, false);
  });

  it('undoes strokes one at a time, newest first, restoring the terrain each cell had', () => {
    const game = creativeGame(['S.~:.G']);
    stroke(game, 'road', [2, 3, 4]);
    stroke(game, 'wall', [4]);
    assert.deepEqual(terrainRows(game), ['..==#.']);
    game.undo();
    assert.deepEqual(terrainRows(game), ['..===.']);
    game.undo();
    assert.deepEqual(terrainRows(game), ['..~:..']);
    game.redo();
    game.redo();
    assert.deepEqual(terrainRows(game), ['..==#.']);
  });

  it('strokes that change nothing are not recorded', () => {
    const game = creativeGame(['S...G']);
    stroke(game, 'wall', [0]);
    stroke(game, 'eraser', [2]);
    assert.equal(game.snapshot().canUndo, false);
  });

  it('a new edit after undo drops the redo stack', () => {
    const game = creativeGame(['S....G']);
    stroke(game, 'wall', [2]);
    game.undo();
    assert.equal(game.snapshot().canRedo, true);
    stroke(game, 'mud', [3]);
    assert.equal(game.snapshot().canRedo, false);
    assert.equal(game.redo(), false);
    assert.deepEqual(terrainRows(game), ['...~..']);
  });

  it('undo during a stroke ends it and undoes it whole', () => {
    const game = creativeGame(['S....G']);
    game.beginStroke('sand', 1);
    game.paintStroke([2, 3]);
    assert.equal(game.undo(), true);
    assert.deepEqual(terrainRows(game), ['......']);
    game.paintStroke(4);
    assert.deepEqual(terrainRows(game), ['......']);
  });

  it('clear map is one undoable entry', () => {
    const game = creativeGame([
      'S.#..',
      '~~#.G',
      '..#==',
    ]);
    game.clearMap();
    assert.deepEqual(terrainRows(game), ['.....', '.....', '.....']);
    const events = recordEvents(game);
    assert.equal(game.undo(), true);
    assert.deepEqual(terrainRows(game), ['..#..', '~~#..', '..#==']);
    assert.equal(game.snapshot().route.found, false);
    assert.equal(events.of('routeChanged').length, 1);
    game.redo();
    assert.deepEqual(terrainRows(game), ['.....', '.....', '.....']);
  });

  it('keeps about 100 entries, dropping the oldest', () => {
    const game = creativeGame(['S..........G']);
    for (let i = 0; i < 105; i++) stroke(game, i % 2 ? 'mud' : 'sand', [5]);
    let undone = 0;
    while (game.undo()) undone++;
    assert.equal(undone, 100);
    // The 5 oldest strokes stay: the cell keeps the terrain of the 5th one.
    assert.equal(game.snapshot().grid.get(5), Terrain.SAND);
    assert.equal(game.snapshot().mapDirty, true);
  });

  it('undoing everything leaves the map clean again; redo makes it dirty', () => {
    const game = creativeGame(['S....G']);
    stroke(game, 'wall', [2]);
    assert.equal(game.snapshot().mapDirty, true);
    game.undo();
    assert.equal(game.snapshot().mapDirty, false);
    game.redo();
    assert.equal(game.snapshot().mapDirty, true);
  });

  it('loading a map clears the history', () => {
    const game = new Game({ cols: 29, rows: 17, screen: null, settings: { creative: true } });
    const { flag, player } = game.snapshot();
    const free = [0, 1, 2].find((cell) => cell !== flag && cell !== player.cell);
    stroke(game, 'wall', [free]);
    game.undo();
    stroke(game, 'mud', [free]);
    game.undo();
    assert.equal(game.snapshot().canRedo, true);
    stroke(game, 'sand', [free]);
    assert.equal(game.snapshot().canUndo, true);
    game.loadMap('empty');
    assert.equal(game.snapshot().canUndo, false);
    assert.equal(game.snapshot().canRedo, false);
    assert.equal(game.undo(), false);
  });

  it('never puts a wall back under the explorer', () => {
    const game = creativeGame(['S#..G']);
    stroke(game, 'eraser', [1]);
    game.pressDirection('right');
    game.tick(200);
    game.releaseDirection('right');
    assert.equal(game.snapshot().player.cell, 1);
    game.undo();
    assert.equal(game.snapshot().grid.get(1), Terrain.GRASS);
    assert.equal(game.snapshot().route.found, true);
  });
});

describe('Game: move flag', () => {
  it('moves the flag to a free cell, emits flagMoved and recomputes the route', () => {
    const game = creativeGame([
      'S...G',
      '.....',
    ]);
    const events = recordEvents(game);
    assert.equal(game.moveFlag(7), true);
    assert.equal(game.snapshot().flag, 7);
    assert.deepEqual(events.of('flagMoved'), [{ from: 4, to: 7 }]);
    const [change] = events.of('routeChanged');
    assert.equal(change.reason, 'flag');
    assert.equal(game.snapshot().route.path.at(-1), 7);
    assert.equal(game.snapshot().route.cost, 3);
    assert.equal(game.snapshot().mapDirty, true);
  });

  it('refuses walls, the explorer cell, the cell it walks into and cells off the map', () => {
    const game = creativeGame(['S.#.G']);
    const events = recordEvents(game);
    assert.equal(game.canPlaceFlag(2), false);
    assert.equal(game.moveFlag(2), false);
    assert.equal(game.canPlaceFlag(0), false);
    assert.equal(game.moveFlag(0), false);
    assert.equal(game.moveFlag(-1), false);
    assert.equal(game.moveFlag(5), false);
    game.pressDirection('right');
    game.tick(50);
    assert.equal(game.canPlaceFlag(1), false);
    assert.equal(game.moveFlag(1), false);
    assert.equal(game.canPlaceFlag(3), true);
    assert.equal(game.snapshot().flag, 4);
    assert.equal(events.of('flagMoved').length, 0);
    assert.equal(game.snapshot().canUndo, false);
  });

  it('only moves the flag in creative mode', () => {
    const game = creativeGame(['S...G'], { creative: false });
    assert.equal(game.moveFlag(2), false);
    assert.equal(game.snapshot().flag, 4);
  });

  it('a flag move is one undo entry: undo and redo restore the flag', () => {
    const game = creativeGame([
      'S...G',
      '.....',
    ]);
    game.moveFlag(7);
    game.moveFlag(9);
    const events = recordEvents(game);
    game.undo();
    assert.equal(game.snapshot().flag, 7);
    assert.deepEqual(events.of('undone'), [{ cells: [], flag: { from: 9, to: 7 } }]);
    assert.equal(game.snapshot().route.path.at(-1), 7);
    game.undo();
    assert.equal(game.snapshot().flag, 4);
    assert.equal(game.snapshot().canUndo, false);
    game.redo();
    assert.equal(game.snapshot().flag, 7);
    assert.deepEqual(events.of('redone'), [{ cells: [], flag: { from: 4, to: 7 } }]);
  });

  it('undo and redo mix strokes and flag moves in order', () => {
    const game = creativeGame(['S.....G']);
    stroke(game, 'mud', [2]);
    game.moveFlag(4);
    stroke(game, 'wall', [6]);
    game.undo();
    assert.deepEqual(terrainRows(game), ['..~....']);
    assert.equal(game.snapshot().flag, 4);
    game.undo();
    assert.equal(game.snapshot().flag, 6);
    game.undo();
    assert.deepEqual(terrainRows(game), ['.......']);
    game.redo();
    game.redo();
    game.redo();
    assert.deepEqual(terrainRows(game), ['..~...#']);
    assert.equal(game.snapshot().flag, 4);
  });
});
