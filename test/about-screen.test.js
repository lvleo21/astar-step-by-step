import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Game } from '../src/core/Game.js';
import { Screen } from '../src/core/Screen.js';
import { parseMap, recordEvents } from './helpers.js';

const OPEN_FIELD = [
  '..........',
  'S........G',
  '..........',
];

/** A game already playing (no screen), unless `options.screen` says otherwise. */
function gameFrom(rows, options = {}) {
  const { grid, start, goal } = parseMap(rows);
  return new Game({ grid, start, goal, screen: null, ...options });
}

describe('Game: about screen', () => {
  it('opens over the title screen and going back returns to it, still paused', () => {
    const game = gameFrom(OPEN_FIELD, { screen: Screen.TITLE });
    const events = recordEvents(game);
    assert.equal(game.openScreen(Screen.ABOUT), true);
    assert.equal(game.snapshot().screen, 'about');
    assert.equal(game.paused, true);
    assert.equal(game.back(), true);
    assert.equal(game.snapshot().screen, 'title');
    assert.equal(game.paused, true);
    assert.deepEqual(events.of('screenChanged'), [
      { screen: 'about', previous: 'title' },
      { screen: 'title', previous: 'about' },
    ]);
    assert.equal(events.of('resumed').length, 0);
  });

  it('opened on its own, going back restores the state from before it', () => {
    const running = gameFrom(OPEN_FIELD);
    running.openScreen(Screen.ABOUT);
    assert.equal(running.paused, true);
    running.back();
    assert.equal(running.screen, null);
    assert.equal(running.paused, false);

    const lightPause = gameFrom(OPEN_FIELD);
    lightPause.pause();
    lightPause.openScreen(Screen.ABOUT);
    lightPause.back();
    assert.equal(lightPause.screen, null);
    assert.equal(lightPause.paused, true);
  });

  it('blocks walking while it is open', () => {
    const game = gameFrom(OPEN_FIELD, { screen: Screen.TITLE });
    game.openScreen(Screen.ABOUT);
    const before = game.snapshot().player.cell;
    game.pressDirection('right');
    game.tick(1000);
    assert.equal(game.snapshot().player.cell, before);
  });
});
