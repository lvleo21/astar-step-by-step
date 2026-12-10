import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Game } from '../src/core/Game.js';
import { Screen } from '../src/core/Screen.js';
import { parseMap, recordEvents } from './helpers.js';

/** A game already playing (no screen), unless `options.screen` says otherwise. */
function gameFrom(rows, options = {}) {
  const { grid, start, goal } = parseMap(rows);
  return new Game({ grid, start, goal, screen: null, ...options });
}

const OPEN_FIELD = [
  '..........',
  'S........G',
  '..........',
];

describe('Game: screens', () => {
  it('starts on the title screen, paused', () => {
    const { grid, start, goal } = parseMap(OPEN_FIELD);
    const game = new Game({ grid, start, goal });
    assert.equal(game.screen, 'title');
    assert.equal(game.snapshot().screen, 'title');
    assert.equal(game.paused, true);
  });

  it('a preset map also starts on the title screen', () => {
    const game = new Game({ cols: 29, rows: 17, map: 'u' });
    assert.equal(game.screen, 'title');
    assert.equal(game.paused, true);
  });

  it('can start without a screen, running', () => {
    const game = gameFrom(OPEN_FIELD);
    assert.equal(game.screen, null);
    assert.equal(game.snapshot().screen, null);
    assert.equal(game.paused, false);
  });

  it('can start with a screen open, paused and without events', () => {
    const { grid, start, goal } = parseMap(OPEN_FIELD);
    const game = new Game({ grid, start, goal, screen: Screen.TITLE });
    assert.equal(game.snapshot().screen, 'title');
    assert.equal(game.paused, true);
    assert.notEqual(game.snapshot().narrator.kind, 'pause');
    // Starting empties the stack and always runs.
    game.start();
    assert.equal(game.screen, null);
    assert.equal(game.paused, false);
  });

  it('opening a screen pauses and shows it as the top screen', () => {
    const game = gameFrom(OPEN_FIELD);
    assert.equal(game.openScreen(Screen.MENU), true);
    const snapshot = game.snapshot();
    assert.equal(snapshot.screen, 'menu');
    assert.equal(snapshot.paused, true);
  });

  it('rejects unknown screens', () => {
    const game = gameFrom(OPEN_FIELD);
    assert.throws(() => game.openScreen('options'), RangeError);
    assert.equal(game.screen, null);
  });

  it('opening the screen already on top does nothing', () => {
    const game = gameFrom(OPEN_FIELD);
    game.openScreen(Screen.MENU);
    const events = recordEvents(game);
    assert.equal(game.openScreen(Screen.MENU), false);
    assert.equal(events.all.length, 0);
    game.back();
    assert.equal(game.screen, null);
  });

  it('going back from the last screen resumes a game that was running', () => {
    const game = gameFrom(OPEN_FIELD);
    game.openScreen(Screen.MENU);
    assert.equal(game.back(), true);
    assert.equal(game.screen, null);
    assert.equal(game.paused, false);
  });

  it('going back from the last screen keeps a light pause', () => {
    const game = gameFrom(OPEN_FIELD);
    game.pause();
    game.openScreen(Screen.MENU);
    game.back();
    assert.equal(game.screen, null);
    assert.equal(game.paused, true);
  });

  it('going back walks down the stack before restoring the pause state', () => {
    const game = gameFrom(OPEN_FIELD);
    game.openScreen(Screen.MENU);
    game.openScreen(Screen.GUIDE);
    assert.equal(game.screen, 'guide');
    game.back();
    assert.equal(game.screen, 'menu');
    assert.equal(game.paused, true);
    game.back();
    assert.equal(game.screen, null);
    assert.equal(game.paused, false);
  });

  it('going back with no screen open does nothing', () => {
    const game = gameFrom(OPEN_FIELD);
    const events = recordEvents(game);
    assert.equal(game.back(), false);
    assert.equal(events.all.length, 0);
  });

  it('cannot resume while a screen is open', () => {
    const game = gameFrom(OPEN_FIELD);
    game.openScreen(Screen.MENU);
    assert.equal(game.resume(), false);
    assert.equal(game.togglePause(), true);
    assert.equal(game.paused, true);
  });

  it('emits screenChanged on every change, with the top screen and the previous one', () => {
    const game = gameFrom(OPEN_FIELD);
    const events = recordEvents(game);
    game.openScreen(Screen.MENU);
    game.openScreen(Screen.GUIDE);
    game.back();
    game.back();
    assert.deepEqual(events.of('screenChanged'), [
      { screen: 'menu', previous: null },
      { screen: 'guide', previous: 'menu' },
      { screen: 'menu', previous: 'guide' },
      { screen: null, previous: 'menu' },
    ]);
  });

  it('the snapshot already shows the new screen when screenChanged fires', () => {
    const game = gameFrom(OPEN_FIELD);
    const seen = [];
    game.on('screenChanged', () => seen.push([game.snapshot().screen, game.snapshot().paused]));
    game.openScreen(Screen.MENU);
    game.back();
    assert.deepEqual(seen, [
      ['menu', true],
      [null, false],
    ]);
  });

  it('opening the first screen pauses once and leaving the last one resumes once', () => {
    const game = gameFrom(OPEN_FIELD);
    const events = recordEvents(game);
    game.openScreen(Screen.MENU);
    game.openScreen(Screen.GUIDE);
    game.back();
    game.back();
    assert.equal(events.of('paused').length, 1);
    assert.equal(events.of('resumed').length, 1);
  });
});

describe('Game: commands while a screen is open', () => {
  it('ignores direction presses and tick moves nothing', () => {
    const game = gameFrom(OPEN_FIELD, { waveDurationMs: 1000 });
    game.openScreen(Screen.MENU);
    const before = game.snapshot();
    game.pressDirection('right');
    game.tick(1000);
    const after = game.snapshot();
    assert.equal(after.player.cell, before.player.cell);
    assert.equal(after.player.moving, false);
    assert.equal(after.wave.step, before.wave.step);
    assert.equal(after.time, before.time);
  });

  it('forgets a direction held when the screen opened', () => {
    const game = gameFrom(OPEN_FIELD);
    game.pressDirection('right');
    game.openScreen(Screen.MENU);
    game.back();
    game.tick(1000);
    // Only the step already under way finishes.
    assert.ok(game.snapshot().player.cell <= 11);
    game.tick(1000);
    assert.ok(game.snapshot().player.cell <= 11);
  });

  it('ignores painting, moving the flag and picking a tool', () => {
    const game = gameFrom(OPEN_FIELD, { settings: { creative: true } });
    game.openScreen(Screen.MENU);
    const events = recordEvents(game);
    assert.equal(game.beginStroke('wall', 2), false);
    assert.deepEqual(game.paintStroke(3), []);
    assert.equal(game.moveFlag(15), false);
    assert.equal(game.setSetting('tool', 'mud'), false);
    assert.equal(game.getSetting('tool'), 'wall');
    assert.equal(events.of('painted').length, 0);
    assert.equal(events.of('flagMoved').length, 0);
    assert.equal(game.snapshot().mapDirty, false);
  });

  it('ignores undo, redo and clearing the map', () => {
    const game = gameFrom(OPEN_FIELD, { settings: { creative: true } });
    game.beginStroke('wall', 2);
    game.endStroke();
    game.openScreen(Screen.MENU);
    assert.equal(game.undo(), false);
    assert.deepEqual(game.clearMap(), []);
    assert.equal(game.snapshot().grid.isWalkable(2), false);
    game.back();
    assert.equal(game.undo(), true);
    game.openScreen(Screen.MENU);
    assert.equal(game.redo(), false);
    assert.equal(game.snapshot().grid.isWalkable(2), true);
  });

  it('still lets the player change settings', () => {
    const game = gameFrom(OPEN_FIELD);
    game.openScreen(Screen.MENU);
    assert.equal(game.setSetting('strategy', 'dijkstra'), true);
    assert.equal(game.snapshot().search.strategy, 'dijkstra');
  });

  it('does not step the search behind a screen', () => {
    const game = gameFrom(OPEN_FIELD);
    game.pause();
    game.openScreen(Screen.MENU);
    assert.equal(game.stepSearch(), null);
    assert.equal(game.snapshot().searchStep, null);
  });
});

describe('Game: step mode from a screen', () => {
  it('empties the stack, keeps the game paused, and stepping advances the trace', () => {
    const game = gameFrom(OPEN_FIELD, { waveDurationMs: 1000 });
    game.openScreen(Screen.MENU);
    game.openScreen(Screen.GUIDE);
    const events = recordEvents(game);
    assert.equal(game.enterStepMode(), true);
    assert.equal(game.screen, null);
    assert.equal(game.paused, true);
    assert.deepEqual(events.of('screenChanged'), [{ screen: null, previous: 'guide' }]);
    assert.equal(events.of('resumed').length, 0);
    const { search } = game.snapshot();
    game.stepSearch();
    game.stepSearch();
    assert.equal(game.snapshot().searchStep.index, 1);
    assert.equal(game.snapshot().searchStep.cell, search.trace[1].cell);
  });

  it('pauses a running game when no screen is open', () => {
    const game = gameFrom(OPEN_FIELD);
    assert.equal(game.enterStepMode(), true);
    assert.equal(game.paused, true);
    assert.equal(game.enterStepMode(), false);
  });
});

describe('Game: start and title screen', () => {
  it('start from the title screen runs the game', () => {
    const game = gameFrom(OPEN_FIELD, { screen: Screen.TITLE, waveDurationMs: 1000 });
    const events = recordEvents(game);
    assert.equal(game.start(), true);
    assert.equal(game.screen, null);
    assert.equal(game.paused, false);
    assert.deepEqual(events.of('screenChanged'), [{ screen: null, previous: 'title' }]);
    game.pressDirection('right');
    game.tick(1000);
    assert.notEqual(game.snapshot().player.cell, parseMap(OPEN_FIELD).start);
  });

  it('starting from the title screen on load keeps the intro narration', () => {
    const game = gameFrom(OPEN_FIELD, { screen: Screen.TITLE });
    const intro = game.snapshot().narrator;
    assert.equal(intro.kind, 'intro');
    game.start();
    assert.deepEqual(game.snapshot().narrator, intro);
  });

  it('starting again after pausing from the menu says the game resumed', () => {
    const game = gameFrom(OPEN_FIELD, { screen: Screen.TITLE });
    const intro = game.snapshot().narrator;
    game.start();
    game.openScreen(Screen.MENU);
    const paused = game.snapshot().narrator;
    game.goToTitle();
    game.start();
    const resumed = game.snapshot().narrator;
    assert.equal(resumed.kind, 'pause');
    assert.notEqual(resumed.text, intro.text);
    assert.notEqual(resumed.text, paused.text);
  });

  for (const screen of [Screen.ABOUT, Screen.GUIDE, Screen.SETTINGS]) {
    it(`opening ${screen} over the title screen and going back returns to it`, () => {
      const game = gameFrom(OPEN_FIELD, { screen: Screen.TITLE });
      const events = recordEvents(game);
      game.openScreen(screen);
      assert.equal(game.screen, screen);
      assert.equal(game.paused, true);
      game.back();
      assert.equal(game.screen, 'title');
      assert.equal(game.paused, true);
      assert.deepEqual(events.of('screenChanged'), [
        { screen, previous: 'title' },
        { screen: 'title', previous: screen },
      ]);
      assert.equal(events.of('resumed').length, 0);
    });
  }

  it('start from a screen opened over the title screen runs the game', () => {
    const game = gameFrom(OPEN_FIELD, { screen: Screen.TITLE });
    game.openScreen(Screen.SETTINGS);
    game.start();
    assert.equal(game.screen, null);
    assert.equal(game.paused, false);
  });

  it('settings changed from the title screen stay after starting', () => {
    const game = gameFrom(OPEN_FIELD, { screen: Screen.TITLE });
    game.openScreen(Screen.SETTINGS);
    assert.equal(game.setSetting('strategy', 'dijkstra'), true);
    game.back();
    game.start();
    assert.equal(game.getSetting('strategy'), 'dijkstra');
  });

  it('the title screen ignores play commands', () => {
    const game = gameFrom(OPEN_FIELD, { screen: Screen.TITLE, settings: { creative: true } });
    const before = game.snapshot();
    game.pressDirection('right');
    game.tick(1000);
    assert.equal(game.snapshot().player.cell, before.player.cell);
    assert.equal(game.beginStroke('wall', 2), false);
  });

  it('going to the title screen from the menu, then starting, carries on with the same game', () => {
    const game = gameFrom(OPEN_FIELD);
    game.pressDirection('right');
    game.tick(1000);
    game.releaseDirection('right');
    game.tick(1000);
    const before = game.snapshot();
    game.openScreen(Screen.MENU);
    game.goToTitle();
    game.start();
    const after = game.snapshot();
    assert.equal(after.paused, false);
    assert.equal(after.player.cell, before.player.cell);
    assert.equal(after.flag, before.flag);
    assert.equal(after.flagsCaptured, before.flagsCaptured);
  });

  it('going to the title screen leaves only it, without touching the game', () => {
    const game = gameFrom(OPEN_FIELD);
    game.pressDirection('right');
    game.tick(1000);
    const before = game.snapshot();
    game.openScreen(Screen.MENU);
    game.openScreen(Screen.GUIDE);
    const events = recordEvents(game);
    game.goToTitle();
    const after = game.snapshot();
    assert.equal(after.screen, 'title');
    assert.equal(after.paused, true);
    assert.equal(after.player.cell, before.player.cell);
    assert.equal(after.flag, before.flag);
    assert.equal(after.flagsCaptured, before.flagsCaptured);
    assert.deepEqual(events.of('screenChanged'), [{ screen: 'title', previous: 'guide' }]);
    // Only the title screen is left on the stack.
    game.back();
    assert.equal(game.screen, null);
  });

  it('start empties the stack and always runs, even from a light pause', () => {
    const game = gameFrom(OPEN_FIELD);
    game.pause();
    game.openScreen(Screen.MENU);
    game.openScreen(Screen.GUIDE);
    game.start();
    assert.equal(game.screen, null);
    assert.equal(game.paused, false);
  });
});
