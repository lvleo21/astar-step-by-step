import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Game } from '../src/core/Game.js';
import { parseMap } from './helpers.js';

// Two directions held at once, as with two fingers on the touch D-pad
// (or two keys): the game must combine them the same way for every input.
function gameFrom(rows, options = {}) {
  const { grid, start, goal } = parseMap(rows);
  return new Game({ grid, start, goal, screen: null, ...options });
}

const OPEN = [
  'S....',
  '.....',
  '.....',
  '....G',
];

describe('Game: two held directions', () => {
  it('walk diagonally when the diagonal setting is on, taking √2 × the base step', () => {
    const game = gameFrom(OPEN, { settings: { diagonal: true } });
    game.pressDirection('right');
    game.pressDirection('down');
    game.tick(Math.ceil(130 * Math.SQRT2));
    assert.equal(game.snapshot().player.cell, 6);
  });

  it('follow the last pressed direction when the diagonal setting is off', () => {
    const game = gameFrom(OPEN, { settings: { diagonal: false } });
    game.pressDirection('right');
    game.pressDirection('down');
    game.tick(130);
    assert.equal(game.snapshot().player.cell, 5);
  });

  it('releasing one of the two keeps walking in the other direction', () => {
    const game = gameFrom(OPEN, { settings: { diagonal: true } });
    game.pressDirection('right');
    game.pressDirection('down');
    game.tick(10);
    game.releaseDirection('down');
    // Finish the diagonal step in progress (≈ 184 ms), then one step right.
    game.tick(Math.ceil(130 * Math.SQRT2) - 10);
    assert.equal(game.snapshot().player.cell, 6);
    game.tick(130);
    assert.equal(game.snapshot().player.cell, 7);
  });

  it('releasing both stops after the cell in progress', () => {
    const game = gameFrom(OPEN, { settings: { diagonal: true } });
    game.pressDirection('right');
    game.pressDirection('down');
    game.tick(10);
    game.releaseDirection('right');
    game.releaseDirection('down');
    game.tick(2000);
    assert.equal(game.snapshot().player.cell, 6);
  });
});
