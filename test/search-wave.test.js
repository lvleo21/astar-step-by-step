import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Game } from '../src/core/Game.js';
import { parseMap } from './helpers.js';

function gameFrom(rows, options = {}) {
  const { grid, start, goal } = parseMap(rows);
  return new Game({ grid, start, goal, screen: null, ...options });
}

const OPEN_FIELD = [
  '..........',
  'S........G',
  '..........',
];

describe('Game: search wave', () => {
  it('starts a wave over the whole trace of the first search', () => {
    const game = gameFrom(OPEN_FIELD);
    const { wave, search } = game.snapshot();
    assert.equal(wave.step, 0);
    assert.equal(wave.total, search.trace.length);
    assert.equal(wave.done, false);
  });

  it('reaches the end of the trace in ~300 ms by default, in trace order', () => {
    const game = gameFrom(OPEN_FIELD);
    const { total } = game.snapshot().wave;
    let last = 0;
    for (let t = 0; t < 300; t += 30) {
      game.tick(30);
      const { step } = game.snapshot().wave;
      assert.ok(step >= last, 'the wave never goes back');
      assert.ok(step <= total);
      last = step;
    }
    const { wave } = game.snapshot();
    assert.equal(wave.step, total);
    assert.equal(wave.done, true);
  });

  it('is halfway through the trace at half the duration', () => {
    const game = gameFrom(OPEN_FIELD, { waveDurationMs: 1000 });
    const { total } = game.snapshot().wave;
    game.tick(500);
    assert.equal(game.snapshot().wave.step, Math.floor(total / 2));
    game.tick(499);
    assert.equal(game.snapshot().wave.done, false);
    game.tick(1);
    assert.equal(game.snapshot().wave.step, total);
  });

  it('stays on the last step once finished', () => {
    const game = gameFrom(OPEN_FIELD);
    game.tick(5000);
    const { wave } = game.snapshot();
    assert.equal(wave.step, wave.total);
  });

  it('a new recompute replaces the wave in the middle of the animation', () => {
    const game = gameFrom(OPEN_FIELD);
    game.tick(150);
    assert.ok(game.snapshot().wave.step > 0);
    game.setSetting('strategy', 'dijkstra');
    const { wave, search } = game.snapshot();
    assert.equal(wave.step, 0);
    assert.equal(wave.total, search.trace.length);
    assert.equal(search.strategy, 'dijkstra');
  });

  it('every step of the explorer restarts the wave from the new search', () => {
    const game = gameFrom(OPEN_FIELD, { waveDurationMs: 1000 });
    game.tick(100);
    game.pressDirection('right');
    game.tick(130);
    game.releaseDirection('right');
    const { wave, search, player } = game.snapshot();
    assert.equal(player.cell, 11);
    assert.equal(search.start, 11);
    assert.equal(wave.step, 0);
    assert.equal(wave.total, search.trace.length);
  });
});

describe('Game: search counters', () => {
  it('reports open list, examined cells and route cost of the current search', () => {
    const game = gameFrom(OPEN_FIELD, { settings: { strategy: 'dijkstra' } });
    const { counters, search } = game.snapshot();
    assert.equal(counters.visited, search.visitedCount);
    assert.equal(counters.open, search.trace.at(-1).openSize);
    assert.equal(counters.cost, 9);
    assert.ok(counters.visited > 10);
  });

  it('follow the search when it changes', () => {
    const game = gameFrom(OPEN_FIELD, { settings: { strategy: 'dijkstra' } });
    const before = game.snapshot().counters.visited;
    game.setSetting('strategy', 'astar');
    const { counters, search } = game.snapshot();
    assert.equal(counters.visited, search.visitedCount);
    assert.ok(counters.visited < before);
  });

  it('has no route cost when there is no path', () => {
    const game = gameFrom([
      'S..#.',
      '...#G',
    ]);
    const { counters } = game.snapshot();
    assert.equal(counters.cost, null);
    assert.equal(counters.open, 0);
    assert.equal(counters.visited, 6);
  });
});
