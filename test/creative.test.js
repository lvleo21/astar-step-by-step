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

describe('Game: creative painting', () => {
  it('painting a wall on the route changes the route and emits painted and routeChanged', () => {
    const game = creativeGame([
      '.....',
      'S...G',
      '.....',
    ]);
    const before = game.snapshot().route.path;
    assert.deepEqual(before, [5, 6, 7, 8, 9]);
    const events = recordEvents(game);
    assert.equal(game.beginStroke('wall', 7), true);
    game.endStroke();
    assert.equal(game.snapshot().grid.get(7), Terrain.WALL);
    assert.deepEqual(events.of('painted'), [{ cells: [7], terrain: Terrain.WALL }]);
    const [change] = events.of('routeChanged');
    assert.equal(change.reason, 'paint');
    assert.ok(!game.snapshot().route.path.includes(7));
    assert.equal(game.snapshot().route.cost, 6);
  });

  it('painting over the explorer or the flag is ignored', () => {
    const game = creativeGame(['S...G']);
    const events = recordEvents(game);
    game.beginStroke('wall', 0);
    game.paintStroke(4);
    game.endStroke();
    assert.deepEqual(terrainRows(game), ['.....']);
    assert.equal(events.of('painted').length, 0);
    assert.equal(events.of('routeChanged').length, 0);
    assert.equal(game.snapshot().mapDirty, false);
  });

  it('a 3×3 brush paints around the cell but skips the explorer and the flag', () => {
    const game = creativeGame([
      '......',
      '.S..G.',
      '......',
      '......',
    ], { brushSize: 3 });
    game.beginStroke('mud', 8);
    game.endStroke();
    assert.deepEqual(terrainRows(game), [
      '.~~~..',
      '..~~..',
      '.~~~..',
      '......',
    ]);
    // Clipped at the right edge; the flag stays on grass.
    game.beginStroke('water', 11);
    game.endStroke();
    assert.deepEqual(terrainRows(game), [
      '.~~~ww',
      '..~~.w',
      '.~~~ww',
      '......',
    ]);
  });

  it('never paints the cell the explorer is walking into', () => {
    const game = creativeGame(['S....G']);
    game.pressDirection('right');
    game.tick(50);
    game.beginStroke('wall', 1);
    game.endStroke();
    assert.equal(game.snapshot().grid.get(1), Terrain.GRASS);
  });

  it('a whole drag recomputes the route once per paint call', () => {
    const game = creativeGame([
      '.......',
      'S.....G',
      '.......',
    ]);
    game.beginStroke('sand', 2);
    const events = recordEvents(game);
    const changed = game.paintStroke([3, 10, 17]);
    assert.deepEqual(changed, [3, 10, 17]);
    assert.equal(events.of('painted').length, 1);
    assert.ok(events.of('routeChanged').length <= 1);
  });

  it('clicking a cell with its own terrain turns it to grass and the rest of the stroke keeps grass', () => {
    const game = creativeGame(['S##..~G']);
    const events = recordEvents(game);
    game.beginStroke('wall', 1);
    game.paintStroke([2, 3, 4, 5]);
    game.endStroke();
    assert.deepEqual(terrainRows(game), ['.......']);
    assert.ok(events.of('painted').every(({ terrain }) => terrain === Terrain.GRASS));

    // A new stroke decides again: a grass cell takes the wall.
    game.beginStroke('wall', 3);
    game.paintStroke(4);
    game.endStroke();
    assert.deepEqual(terrainRows(game), ['...##..']);
  });

  it('the eraser turns cells back to grass, even when the first cell is grass', () => {
    const game = creativeGame(['S.#~:=wG']);
    game.beginStroke('eraser', 1);
    game.paintStroke([2, 3, 4, 5, 6]);
    game.endStroke();
    assert.deepEqual(terrainRows(game), ['........']);
  });

  it('clear map turns every cell to grass, emits mapCleared and recomputes the route', () => {
    const game = creativeGame([
      'S.#..',
      '~~#.G',
      '..#==',
    ]);
    assert.equal(game.snapshot().route.found, false);
    const events = recordEvents(game);
    const changed = game.clearMap();
    assert.equal(changed.length, 7);
    assert.deepEqual(terrainRows(game), ['.....', '.....', '.....']);
    assert.deepEqual(events.of('mapCleared'), [{ cells: changed }]);
    assert.equal(events.of('routeChanged')[0].reason, 'clear');
    assert.equal(game.snapshot().route.found, true);
    assert.equal(game.snapshot().mapDirty, true);

    events.clear();
    assert.deepEqual(game.clearMap(), []);
    assert.equal(events.all.length, 0);
  });

  it('does not paint while creative mode is off', () => {
    const game = creativeGame(['S...G'], { creative: false });
    const events = recordEvents(game);
    assert.equal(game.beginStroke('wall', 2), false);
    game.paintStroke(3);
    game.endStroke();
    assert.deepEqual(terrainRows(game), ['.....']);
    assert.equal(events.of('painted').length, 0);
  });

  it('turning creative mode off ends the stroke in progress', () => {
    const game = creativeGame(['S....G']);
    game.beginStroke('wall', 2);
    game.setSetting('creative', false);
    game.paintStroke(3);
    assert.deepEqual(terrainRows(game), ['..#...']);
  });

  it('ignores paint calls without a stroke and cells outside the map', () => {
    const game = creativeGame(['S...G']);
    assert.deepEqual(game.paintStroke(2), []);
    assert.equal(game.beginStroke('wall', -1), false);
    assert.equal(game.beginStroke('wall', 99), false);
    assert.deepEqual(terrainRows(game), ['.....']);
  });

  it('endStroke reports the terrain each touched cell had before the stroke', () => {
    const game = creativeGame(['S.~:.G']);
    game.beginStroke('road', 2);
    game.paintStroke([3, 4]);
    const stroke = game.endStroke();
    assert.equal(stroke.tool, 'road');
    assert.equal(stroke.terrain, Terrain.ROAD);
    assert.deepEqual([...stroke.before], [
      [2, Terrain.MUD],
      [3, Terrain.SAND],
      [4, Terrain.GRASS],
    ]);
    assert.equal(game.endStroke(), null);
  });

  it('marks the map dirty after an edit until the next map load', () => {
    const game = new Game({ cols: 29, rows: 17, screen: null, settings: { creative: true } });
    assert.equal(game.snapshot().mapDirty, false);
    const { flag, player } = game.snapshot();
    const free = [0, 1, 2].find((cell) => cell !== flag && cell !== player.cell);
    game.beginStroke('wall', free);
    game.endStroke();
    assert.equal(game.snapshot().mapDirty, true);
    game.loadMap('empty');
    assert.equal(game.snapshot().mapDirty, false);
  });
});

describe('Game: creative settings', () => {
  it('defaults to creative off, the wall tool and a 1×1 brush', () => {
    const { settings } = new Game({ cols: 10, rows: 8 }).snapshot();
    assert.equal(settings.creative, false);
    assert.equal(settings.tool, 'wall');
    assert.equal(settings.brushSize, 1);
  });

  it('accepts the paint tools and brush sizes and rejects anything else', () => {
    const game = new Game({ cols: 10, rows: 8, screen: null });
    for (const tool of ['wall', 'mud', 'sand', 'water', 'road', 'eraser']) game.setSetting('tool', tool);
    assert.equal(game.setSetting('brushSize', 3), true);
    assert.throws(() => game.setSetting('tool', 'grass'), TypeError);
    assert.throws(() => game.setSetting('brushSize', 2), TypeError);
    assert.throws(() => game.setSetting('creative', 'yes'), TypeError);
  });
});
