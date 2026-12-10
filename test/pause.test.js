import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Game } from '../src/core/Game.js';
import { parseMap, recordEvents } from './helpers.js';

function gameFrom(rows, options = {}) {
  const { grid, start, goal } = parseMap(rows);
  return new Game({ grid, start, goal, screen: null, ...options });
}

const OPEN_FIELD = [
  '..........',
  'S........G',
  '..........',
];

describe('Game: pause', () => {
  it('starts running and reports the pause state in the snapshot', () => {
    const game = gameFrom(OPEN_FIELD);
    assert.equal(game.snapshot().paused, false);
    game.pause();
    assert.equal(game.snapshot().paused, true);
    game.resume();
    assert.equal(game.snapshot().paused, false);
  });

  it('emits paused and resumed once per change', () => {
    const game = gameFrom(OPEN_FIELD);
    const events = recordEvents(game);
    assert.equal(game.pause(), true);
    assert.equal(game.pause(), false);
    assert.equal(game.resume(), true);
    assert.equal(game.resume(), false);
    assert.equal(events.of('paused').length, 1);
    assert.equal(events.of('resumed').length, 1);
  });

  it('togglePause alternates between paused and running', () => {
    const game = gameFrom(OPEN_FIELD);
    assert.equal(game.togglePause(), true);
    assert.equal(game.snapshot().paused, true);
    assert.equal(game.togglePause(), false);
    assert.equal(game.snapshot().paused, false);
  });

  it('while paused, tick moves neither the explorer nor the wave', () => {
    const game = gameFrom(OPEN_FIELD);
    game.pressDirection('right');
    game.tick(50);
    const before = game.snapshot();
    assert.ok(before.player.moving);
    game.pause();
    game.tick(1000);
    const after = game.snapshot();
    assert.equal(after.player.cell, before.player.cell);
    assert.equal(after.player.progress, before.player.progress);
    assert.equal(after.wave.step, before.wave.step);
    assert.equal(after.wave.done, false);
  });

  it('ignores direction presses while paused', () => {
    const game = gameFrom(OPEN_FIELD);
    game.pause();
    game.pressDirection('right');
    game.resume();
    game.tick(500);
    assert.equal(game.snapshot().player.cell, 10);
  });

  it('forgets held directions when pausing, but finishes the step in progress after resuming', () => {
    const game = gameFrom(OPEN_FIELD);
    game.pressDirection('right');
    game.tick(50);
    game.pause();
    game.resume();
    game.tick(1000);
    assert.equal(game.snapshot().player.cell, 11);
  });

  it('resuming lets the wave carry on', () => {
    const game = gameFrom(OPEN_FIELD);
    game.pause();
    game.tick(1000);
    game.resume();
    game.tick(300);
    assert.equal(game.snapshot().wave.done, true);
  });
});

describe('Game: step mode', () => {
  it('only steps while paused', () => {
    const game = gameFrom(OPEN_FIELD);
    const events = recordEvents(game);
    assert.equal(game.stepSearch(), null);
    assert.equal(events.of('searchStepped').length, 0);
    assert.equal(game.snapshot().searchStep, null);
  });

  it('advances the replay by exactly one examined cell and emits searchStepped', () => {
    const game = gameFrom(OPEN_FIELD, { waveDurationMs: 1000 });
    game.pause();
    const events = recordEvents(game);
    game.stepSearch();
    const { wave, search, searchStep } = game.snapshot();
    assert.equal(wave.step, 1);
    assert.equal(searchStep.index, 0);
    assert.equal(searchStep.cell, search.start);
    const [payload] = events.of('searchStepped');
    assert.equal(payload.index, 0);
    assert.deepEqual(payload.step, search.trace[0]);
    game.stepSearch();
    assert.equal(game.snapshot().wave.step, 2);
    assert.equal(game.snapshot().searchStep.index, 1);
    assert.equal(game.snapshot().searchStep.cell, search.trace[1].cell);
  });

  it('continues from where the wave was frozen', () => {
    const game = gameFrom(OPEN_FIELD, { waveDurationMs: 1000 });
    game.tick(500);
    const { step } = game.snapshot().wave;
    assert.ok(step > 0);
    game.pause();
    game.stepSearch();
    assert.equal(game.snapshot().searchStep.index, step);
    assert.equal(game.snapshot().wave.step, step + 1);
  });

  it('restarts the replay from the first step when the wave had finished', () => {
    const game = gameFrom(OPEN_FIELD);
    game.tick(1000);
    assert.equal(game.snapshot().wave.done, true);
    game.pause();
    game.stepSearch();
    const { wave, searchStep } = game.snapshot();
    assert.equal(searchStep.index, 0);
    assert.equal(wave.step, 1);
    assert.equal(wave.done, false);
  });

  it('walks the whole trace one step at a time, then starts over', () => {
    const game = gameFrom(OPEN_FIELD);
    game.pause();
    const { trace } = game.snapshot().search;
    const events = recordEvents(game);
    for (let i = 0; i < trace.length; i++) game.stepSearch();
    assert.deepEqual(events.of('searchStepped').map((p) => p.step.cell), trace.map((s) => s.cell));
    assert.equal(game.snapshot().wave.done, true);
    game.stepSearch();
    assert.equal(game.snapshot().searchStep.index, 0);
  });

  it('counters show the open list and examined cells at the current step', () => {
    const game = gameFrom(OPEN_FIELD);
    game.pause();
    game.stepSearch();
    game.stepSearch();
    const { counters, search } = game.snapshot();
    assert.equal(counters.visited, 2);
    assert.equal(counters.open, search.trace[1].openSize);
    game.resume();
    assert.equal(game.snapshot().counters.visited, search.visitedCount);
  });

  it('does not move the explorer', () => {
    const game = gameFrom(OPEN_FIELD);
    game.pause();
    game.pressDirection('right');
    game.stepSearch();
    game.tick(500);
    assert.equal(game.snapshot().player.cell, 10);
  });

  it('after resuming, the wave keeps animating from the stepped position', () => {
    const game = gameFrom(OPEN_FIELD, { waveDurationMs: 1000 });
    game.pause();
    game.stepSearch();
    game.stepSearch();
    game.resume();
    assert.equal(game.snapshot().searchStep, null);
    assert.equal(game.snapshot().wave.step, 2);
    game.tick(100);
    assert.ok(game.snapshot().wave.step >= 2);
    game.tick(1000);
    assert.equal(game.snapshot().wave.done, true);
  });

  it('a recompute while paused leaves step mode and restarts the wave', () => {
    const game = gameFrom(OPEN_FIELD);
    game.pause();
    game.stepSearch();
    game.setSetting('strategy', 'dijkstra');
    const { searchStep, wave, paused } = game.snapshot();
    assert.equal(paused, true);
    assert.equal(searchStep, null);
    assert.equal(wave.step, 0);
  });
});

describe('Game: step narration', () => {
  const MAP = [
    '.....',
    'S...G',
    '.....',
  ];

  it('narrates pausing, mentioning the step button and the arrow key', () => {
    const game = gameFrom(MAP);
    game.pause();
    const { narrator } = game.snapshot();
    assert.equal(narrator.kind, 'pause');
    assert.match(narrator.text, /Passo/);
    assert.match(narrator.text, /→/);
    game.resume();
    assert.equal(game.snapshot().narrator.kind, 'pause');
    assert.notEqual(game.snapshot().narrator.text, narrator.text);
  });

  it('explains the examined cell, the A* rule, g + h = f and the new neighbours', () => {
    const game = gameFrom(MAP);
    game.pause();
    game.stepSearch();
    game.stepSearch();
    const { narrator, search } = game.snapshot();
    const step = search.trace[1];
    assert.equal(narrator.kind, 'step');
    // Second examined cell is (2, 2) in 1-based column/row: right of the start.
    assert.equal(step.cell, 6);
    assert.match(narrator.text, /\(2, 2\)/);
    assert.match(narrator.text, /menor f = g \+ h/);
    assert.ok(narrator.text.includes(`${step.g} + ${step.h} = ${step.f}`), narrator.text);
    assert.match(narrator.text, new RegExp(`${step.added.length} vizinhos? novos?`));
  });

  it('formats decimals the PT-BR way', () => {
    const game = gameFrom(['S..', '..G'], { settings: { diagonal: true } });
    game.pause();
    game.stepSearch();
    game.stepSearch();
    const { narrator, search } = game.snapshot();
    assert.ok(search.trace[1].g % 1 !== 0);
    assert.match(narrator.text, /1,4/);
  });

  for (const [strategy, rule] of [
    ['dijkstra', /menor g/],
    ['greedy', /menor h/],
  ]) {
    it(`explains the ${strategy} rule`, () => {
      const game = gameFrom(MAP, { settings: { strategy } });
      game.pause();
      game.stepSearch();
      game.stepSearch();
      assert.match(game.snapshot().narrator.text, rule);
    });
  }

  it('says when the step reaches the flag', () => {
    const game = gameFrom(MAP);
    game.pause();
    const { trace } = game.snapshot().search;
    for (let i = 0; i < trace.length; i++) game.stepSearch();
    assert.match(game.snapshot().narrator.text, /bandeira/);
  });

  it('says when the open list runs out without reaching the flag', () => {
    const game = gameFrom(['S..#.', '...#G']);
    game.pause();
    const { trace } = game.snapshot().search;
    for (let i = 0; i < trace.length; i++) game.stepSearch();
    assert.match(game.snapshot().narrator.text, /fila esvaziou/);
  });

  it('starts the narration at the explorer cell', () => {
    const game = gameFrom(MAP);
    game.pause();
    game.stepSearch();
    const { text } = game.snapshot().narrator;
    assert.match(text, /Passo 1 de \d+/);
    assert.match(text, /\(1, 2\)/);
    assert.match(text, /explorador/);
  });
});
