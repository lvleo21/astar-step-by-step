import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Game } from '../src/core/Game.js';
import { NumberFormat } from '../src/i18n/NumberFormat.js';
import { parseMap } from './helpers.js';

function gameFrom(rows, options = {}) {
  const { grid, start, goal } = parseMap(rows);
  return new Game({ grid, start, goal, screen: null, ...options });
}

const ROAD_DETOUR = [
  '=========',
  '=.......=',
  'S.......G',
];
const OPEN = [
  'S....',
  '.....',
  '....G',
];

describe('Game: narrating search settings', () => {
  for (const [strategy, rule] of [
    ['astar', /menor f = g \+ h/],
    ['dijkstra', /menor g.*círculo/s],
    ['greedy', /menor h.*pode errar/s],
  ]) {
    it(`explains the ${strategy} rule when the strategy changes to it`, () => {
      const game = gameFrom(OPEN, { settings: { strategy: strategy === 'astar' ? 'dijkstra' : 'astar' } });
      game.setSetting('strategy', strategy);
      const { narrator, route } = game.snapshot();
      assert.match(narrator.text, rule);
      assert.ok(narrator.text.includes(`custo ${NumberFormat.decimal(route.cost)}`), narrator.text);
    });
  }

  it('explains the strategy rule even when the route stays the same', () => {
    const game = gameFrom(['S...G']);
    game.setSetting('strategy', 'dijkstra');
    assert.match(game.snapshot().narrator.text, /Dijkstra/);
  });

  for (const [settings, value, rule] of [
    [{}, 'euclidean', /linha reta/i],
    [{ heuristic: 'euclidean' }, 'manhattan', /Manhattan/],
    [{ heuristic: 'euclidean', diagonal: true }, 'manhattan', /octil/],
  ]) {
    it(`explains the heuristic when it changes to ${value}${settings.diagonal ? ' with the diagonal on' : ''}`, () => {
      const game = gameFrom(OPEN, { settings });
      game.setSetting('heuristic', value);
      assert.match(game.snapshot().narrator.text, rule);
    });
  }

  it('says Dijkstra ignores the heuristic', () => {
    const game = gameFrom(OPEN, { settings: { strategy: 'dijkstra' } });
    game.setSetting('heuristic', 'euclidean');
    assert.match(game.snapshot().narrator.text, /ignora o h/);
  });

  it('explains the diagonal and that Manhattan turns octile', () => {
    const game = gameFrom(OPEN);
    game.setSetting('diagonal', true);
    const { text } = game.snapshot().narrator;
    assert.match(text, /8 direções/);
    assert.match(text, /√2/);
    assert.match(text, /octil/);
    assert.match(text, /Antes custava 6\./);
    game.setSetting('diagonal', false);
    assert.match(game.snapshot().narrator.text, /4 direções/);
  });

  it('explains what the unadjusted guess does', () => {
    const game = gameFrom(OPEN);
    game.setSetting('adjustHeuristic', false);
    const { text } = game.snapshot().narrator;
    assert.match(text, /Palpite sem ajuste/);
    assert.match(text, /nada é mais barato que a grama/);
  });
});

describe('Game: narrating strategy comparisons', () => {
  it('when greedy pays more than A*, says by how much', () => {
    const game = new Game({ cols: 29, rows: 17, settings: { diagonal: true } });
    game.setSetting('strategy', 'greedy');
    const { scoreboard } = game.snapshot();
    const diff = NumberFormat.decimal(scoreboard.greedy.cost - scoreboard.astar.cost);
    const { text } = game.snapshot().narrator;
    assert.match(text, /menor h/);
    assert.ok(text.includes(`A rota da gulosa custa ${NumberFormat.decimal(scoreboard.greedy.cost)}`), text);
    assert.ok(text.includes(`${diff} a mais`), text);
  });

  it('comments on greedy when turning the diagonal on makes it costlier', () => {
    const game = new Game({ cols: 29, rows: 17, settings: { strategy: 'greedy' } });
    game.setSetting('diagonal', true);
    assert.match(game.snapshot().narrator.text, /a mais/);
  });

  it('does not comment on greedy when it ties with A*', () => {
    const game = gameFrom(OPEN);
    game.setSetting('strategy', 'greedy');
    assert.doesNotMatch(game.snapshot().narrator.text, /a mais/);
  });

  it('explains admissibility when the unadjusted guess makes A* suboptimal on a map with road', () => {
    const game = gameFrom(ROAD_DETOUR);
    game.setSetting('adjustHeuristic', false);
    const { text } = game.snapshot().narrator;
    assert.match(text, /admissível/);
    assert.match(text, /nunca pode exagerar/);
    assert.match(text, /estrada custa 0,5/);
    assert.ok(text.includes('custo 8'), text);
    assert.ok(text.includes('pagar 6,5'), text);
  });

  it('turning the adjustment back on says A* is optimal again', () => {
    const game = gameFrom(ROAD_DETOUR, { settings: { adjustHeuristic: false } });
    game.setSetting('adjustHeuristic', true);
    const { text } = game.snapshot().narrator;
    assert.match(text, /melhor rota/);
    assert.doesNotMatch(text, /admissível/);
    assert.match(text, /custo 6,5/);
  });

  it('explains admissibility when switching to A* with the unadjusted guess', () => {
    const game = gameFrom(ROAD_DETOUR, { settings: { strategy: 'dijkstra', adjustHeuristic: false } });
    game.setSetting('strategy', 'astar');
    assert.match(game.snapshot().narrator.text, /admissível/);
  });

  it('keeps the intro on the first search, even when greedy pays more', () => {
    const game = new Game({ cols: 29, rows: 17, settings: { strategy: 'greedy', diagonal: true } });
    assert.equal(game.snapshot().narrator.kind, 'intro');
  });

  it('stays quiet about comparisons while the explorer walks', () => {
    const game = new Game({ cols: 29, rows: 17, settings: { strategy: 'greedy', diagonal: true } });
    game.pressDirection('left');
    game.tick(130);
    assert.notEqual(game.snapshot().narrator.kind, 'compare');
  });
});
