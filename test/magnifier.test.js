import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Game } from '../src/core/Game.js';
import { parseMap, recordEvents } from './helpers.js';

function game(rows, settings = {}) {
  const { grid, start, goal } = parseMap(rows);
  return new Game({ grid, start, goal, screen: null, settings: { creative: true, tool: 'magnifier', ...settings } });
}

describe('Game: magnifier', () => {
  it('accepts the magnifier and flag tools, which do not paint', () => {
    const g = game(['S...G']);
    g.setSetting('tool', 'flag');
    assert.equal(g.getSetting('tool'), 'flag');
    assert.equal(g.beginStroke('flag', 2), false);
    assert.equal(g.beginStroke('magnifier', 2), false);
    assert.equal(g.snapshot().mapDirty, false);
  });

  it('a reached cell shows g + h = f in the narrator, counting x and y from 1', () => {
    const g = game([
      '......',
      'S....G',
    ]);
    const events = recordEvents(g);
    const info = g.inspectCell(8); // (2, 1)
    assert.equal(info.reached, true);
    assert.equal(info.examined, true);
    assert.equal(info.g, 2);
    assert.equal(info.h, 3);
    assert.equal(info.f, 5);
    assert.equal(events.of('cellInspected').length, 1);
    const { narrator } = g.snapshot();
    assert.equal(narrator.kind, 'magnifier');
    assert.match(narrator.text, /\(3, 2\)/);
    assert.match(narrator.text, /grama/);
    assert.match(narrator.text, /2 \+ 3 = 5/);
    assert.deepEqual(g.snapshot().inspected, info);
  });

  it('a cell only in the open list is reached but not examined yet', () => {
    const g = game(['S...G', '.....', '.....']);
    // Directly below the start: g = 1, reached when the start was expanded, never examined (A* goes straight).
    const info = g.inspectCell(5);
    assert.equal(info.reached, true);
    assert.equal(info.examined, false);
    assert.match(g.snapshot().narrator.text, /fila/);
  });

  it('a cell the search never reached shows "ainda não alcançada" and only h', () => {
    const g = game([
      'S..G...',
      '.......',
      '.......',
    ]);
    const info = g.inspectCell(20); // (6, 2), far behind the flag
    assert.equal(info.reached, false);
    assert.equal(info.g, null);
    assert.equal(info.f, null);
    assert.equal(info.h, 3 + 2);
    const { text } = g.snapshot().narrator;
    assert.match(text, /ainda não alcançada/);
    assert.match(text, /h = 5/);
    assert.doesNotMatch(text, /g \+ h = f/);
  });

  it('a wall is "bloqueada"', () => {
    const g = game(['S.#.G']);
    const info = g.inspectCell(2);
    assert.equal(info.walkable, false);
    assert.equal(info.reached, false);
    const { text } = g.snapshot().narrator;
    assert.match(text, /parede/);
    assert.match(text, /bloqueada/);
  });

  it('follows the current search: a recompute updates the inspected numbers', () => {
    const g = game([
      '.....',
      'S...G',
      '.....',
    ]);
    assert.equal(g.inspectCell(8).g, 3);
    const events = recordEvents(g);
    g.setSetting('tool', 'wall');
    g.beginStroke('wall', 7);
    g.endStroke();
    const [info] = events.of('cellInspected');
    assert.equal(info.cell, 8);
    assert.equal(info.g, 5);
    assert.match(g.snapshot().narrator.text, /5 \+ 1 = 6/);
  });

  it('inspectCell(-1) stops inspecting', () => {
    const g = game(['S...G']);
    g.inspectCell(2);
    assert.equal(g.inspectCell(-1), null);
    assert.equal(g.snapshot().inspected, null);
    const events = recordEvents(g);
    g.moveFlag(3);
    assert.equal(events.of('cellInspected').length, 0);
  });
});
