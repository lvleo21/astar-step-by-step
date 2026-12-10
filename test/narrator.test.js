import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Game } from '../src/core/Game.js';
import { MapCatalog } from '../src/core/maps/MapCatalog.js';
import { STRINGS } from '../src/i18n/strings.js';
import { parseMap, recordEvents } from './helpers.js';

function gameFrom(rows, options = {}) {
  const { grid, start, goal } = parseMap(rows);
  return new Game({ grid, start, goal, screen: null, ...options });
}

const terrainName = (key) => STRINGS.terrain[key] ?? key;

describe('Game: narrator', () => {
  it('opens with a message explaining the goal and the controls', () => {
    const { narrator } = new Game({ cols: 29, rows: 17 }).snapshot();
    assert.equal(narrator.kind, 'intro');
    assert.match(narrator.text, /bandeira/);
    assert.match(narrator.text, /WASD/);
  });

  for (const [key, cost, costText] of [
    ['mud', 5, '5'],
    ['sand', 2, '2'],
    ['water', 3, '3'],
    ['road', 0.5, '0,5'],
  ]) {
    it(`explains the cost when the explorer enters ${key}`, () => {
      const game = gameFrom(['S...G']);
      game.emit('enteredTerrain', { cell: 1, terrain: 99, key, cost });
      const { narrator } = game.snapshot();
      assert.equal(narrator.kind, 'terrain');
      assert.ok(narrator.text.includes(terrainName(key)), narrator.text);
      assert.ok(narrator.text.includes(`custa ${costText}`) || narrator.text.includes(`custa só ${costText}`), narrator.text);
    });
  }

  it('says expensive terrain slows down and cheap terrain speeds up', () => {
    const game = gameFrom(['S...G']);
    game.emit('enteredTerrain', { cell: 1, terrain: 99, key: 'mud', cost: 5 });
    assert.match(game.snapshot().narrator.text, /lento/);
    game.emit('enteredTerrain', { cell: 2, terrain: 98, key: 'road', cost: 0.5 });
    assert.match(game.snapshot().narrator.text, /rápido/);
  });

  it('does not repeat itself while the explorer stays on the same terrain', () => {
    const game = gameFrom(['S...G']);
    game.emit('enteredTerrain', { cell: 1, terrain: 99, key: 'mud', cost: 5 });
    const { id } = game.snapshot().narrator;
    game.emit('enteredTerrain', { cell: 2, terrain: 99, key: 'mud', cost: 5 });
    assert.equal(game.snapshot().narrator.id, id);
  });

  it('only mentions grass when coming back to it from another terrain', () => {
    const game = gameFrom(['S...G']);
    game.emit('enteredTerrain', { cell: 1, terrain: 0, key: 'grass', cost: 1 });
    assert.equal(game.snapshot().narrator.kind, 'intro');
    game.emit('enteredTerrain', { cell: 2, terrain: 99, key: 'mud', cost: 5 });
    game.emit('enteredTerrain', { cell: 3, terrain: 0, key: 'grass', cost: 1 });
    const { narrator } = game.snapshot();
    assert.equal(narrator.kind, 'terrain');
    assert.ok(narrator.text.includes(terrainName('grass')));
  });

  it('stays quiet while the explorer walks along the route', () => {
    const game = gameFrom(['S....G']);
    game.pressDirection('right');
    game.tick(130 * 3);
    assert.equal(game.snapshot().narrator.kind, 'intro');
  });

  it('explains when the explorer leaves the route and it is recomputed', () => {
    const game = gameFrom([
      '.....',
      'S...G',
      '.....',
    ]);
    game.pressDirection('up');
    game.tick(130);
    const { narrator, route } = game.snapshot();
    assert.equal(narrator.kind, 'route');
    assert.match(narrator.text, /saiu da rota/);
    assert.ok(narrator.text.includes(`custo ${route.cost}`));
  });

  it('keeps the terrain explanation when it caused the recompute', () => {
    const game = gameFrom([
      '.....',
      'S...G',
      '.....',
    ]);
    game.emit('enteredTerrain', { cell: 0, terrain: 99, key: 'mud', cost: 5 });
    game.pressDirection('up');
    game.tick(130);
    assert.equal(game.snapshot().narrator.kind, 'terrain');
  });

  it('explains route changes caused by a settings change, with the old and new cost', () => {
    const game = gameFrom([
      'S....',
      '....G',
    ]);
    const events = recordEvents(game);
    game.setSetting('diagonal', true);
    assert.equal(events.of('routeChanged').length, 1);
    const { narrator } = game.snapshot();
    assert.equal(narrator.kind, 'route');
    assert.match(narrator.text, /configurações/);
    assert.match(narrator.text, /Antes custava 5\./);
  });

  it('explains a map without a path, and the explorer can still walk', () => {
    const game = gameFrom([
      'S..#.',
      '...#G',
    ]);
    assert.equal(game.snapshot().narrator.kind, 'noPath');
    assert.equal(game.snapshot().narrator.text, STRINGS.narrator.noPath);
    const events = recordEvents(game);
    game.pressDirection('right');
    game.tick(130);
    assert.equal(events.of('noPath').length, 1);
    assert.equal(game.snapshot().player.cell, 1);
    assert.equal(game.snapshot().narrator.kind, 'noPath');
  });

  it('changes the message id only when the text changes', () => {
    const game = gameFrom([
      'S..#.',
      '...#G',
    ]);
    const { id } = game.snapshot().narrator;
    game.pressDirection('right');
    game.tick(260);
    assert.equal(game.snapshot().narrator.id, id);
  });
});

describe('Narrator: ready-made maps', () => {
  it('keeps the intro on the first load and narrates later map loads with their lesson', () => {
    const game = new Game({ cols: 29, rows: 17, map: 'u' });
    assert.equal(game.snapshot().narrator.kind, 'intro');
    game.loadMap('swamp');
    const { narrator } = game.snapshot();
    assert.equal(narrator.kind, 'map');
    assert.ok(narrator.text.includes(STRINGS.maps.swamp));
    assert.ok(narrator.text.includes(STRINGS.narrator.mapLessons.swamp));
  });

  it('has a lesson for every ready-made map', () => {
    for (const id of MapCatalog.ids()) assert.ok(STRINGS.narrator.mapLessons[id], `missing lesson for ${id}`);
  });
});
