import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Game } from '../src/core/Game.js';
import { parseMap, recordEvents } from './helpers.js';

function gameFrom(rows, options = {}) {
  const { grid, start, goal } = parseMap(rows);
  return new Game({ grid, start, goal, ...options });
}

const OPEN_FIELD = [
  '..........',
  'S........G',
  '..........',
];

describe('Game: sound settings', () => {
  it('defaults to effects at 0.6, music off at 0.4', () => {
    const game = gameFrom(OPEN_FIELD);
    assert.equal(game.getSetting('sfxVolume'), 0.6);
    assert.equal(game.getSetting('musicEnabled'), false);
    assert.equal(game.getSetting('musicVolume'), 0.4);
    const { settings } = game.snapshot();
    assert.equal(settings.sfxVolume, 0.6);
    assert.equal(settings.musicEnabled, false);
    assert.equal(settings.musicVolume, 0.4);
  });

  it('changing them emits settingsChanged and never recomputes the route', () => {
    const game = gameFrom(OPEN_FIELD);
    const search = game.snapshot().search;
    const events = recordEvents(game);
    assert.equal(game.setSetting('sfxVolume', 0.25), true);
    assert.equal(game.setSetting('musicEnabled', true), true);
    assert.equal(game.setSetting('musicVolume', 1), true);
    assert.deepEqual(events.of('settingsChanged'), [
      { key: 'sfxVolume', value: 0.25 },
      { key: 'musicEnabled', value: true },
      { key: 'musicVolume', value: 1 },
    ]);
    assert.equal(events.of('scoreboardUpdated').length, 0);
    assert.equal(game.snapshot().search, search);
  });

  it('effects and music volumes are independent', () => {
    const game = gameFrom(OPEN_FIELD);
    game.setSetting('sfxVolume', 0);
    assert.equal(game.getSetting('musicVolume'), 0.4);
    game.setSetting('musicVolume', 0.9);
    assert.equal(game.getSetting('sfxVolume'), 0);
  });

  it('rejects volumes outside 0..1 and a non-boolean music switch', () => {
    const game = gameFrom(OPEN_FIELD);
    const events = recordEvents(game);
    for (const [key, value] of [
      ['sfxVolume', -0.1],
      ['sfxVolume', 1.5],
      ['sfxVolume', Number.NaN],
      ['musicVolume', '0.5'],
      ['musicEnabled', 1],
    ]) {
      assert.throws(() => game.setSetting(key, value), TypeError, `${key}=${value}`);
    }
    assert.equal(events.all.length, 0);
  });

  it('ignores invalid initial values', () => {
    const game = gameFrom(OPEN_FIELD, { settings: { sfxVolume: 3, musicEnabled: 'yes', musicVolume: 0.1 } });
    assert.equal(game.getSetting('sfxVolume'), 0.6);
    assert.equal(game.getSetting('musicEnabled'), false);
    assert.equal(game.getSetting('musicVolume'), 0.1);
  });
});

describe('Game: waveTick', () => {
  it('reports each advance of the wave, ending with done', () => {
    const game = gameFrom(OPEN_FIELD, { waveDurationMs: 1000 });
    const events = recordEvents(game);
    const { total } = game.snapshot().wave;
    game.tick(500);
    game.tick(500);
    const ticks = events.of('waveTick');
    assert.deepEqual(ticks, [
      { step: Math.floor(total / 2), total, done: false },
      { step: total, total, done: true },
    ]);
  });

  it('is not emitted once the wave has finished, nor when it did not advance', () => {
    const game = gameFrom(OPEN_FIELD, { waveDurationMs: 1000 });
    const events = recordEvents(game);
    game.tick(1);
    assert.equal(events.of('waveTick').length, 0, 'too little time for one more step');
    game.tick(2000);
    events.clear();
    game.tick(100);
    assert.equal(events.of('waveTick').length, 0);
  });

  it('is frozen while paused; stepping emits searchStepped instead', () => {
    const game = gameFrom(OPEN_FIELD);
    const events = recordEvents(game);
    game.pause();
    game.tick(500);
    game.stepSearch();
    assert.equal(events.of('waveTick').length, 0);
    assert.equal(events.of('searchStepped').length, 1);
    game.resume();
    game.tick(500);
    assert.equal(events.of('waveTick').at(-1).done, true);
  });

  it('starts over with the new wave after a recompute', () => {
    const game = gameFrom(OPEN_FIELD);
    game.tick(1000);
    const events = recordEvents(game);
    game.setSetting('strategy', 'dijkstra');
    game.tick(30);
    const [tick] = events.of('waveTick');
    assert.equal(tick.total, game.snapshot().search.trace.length);
    assert.ok(tick.step > 0 && tick.step < tick.total);
  });
});
