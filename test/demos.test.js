import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DemoCatalog } from '../src/core/DemoCatalog.js';
import { Game } from '../src/core/Game.js';
import { recordEvents } from './helpers.js';

/** Wide screens the game really fits (GridLayout.fit of common windows and cell sizes). */
const WIDE_GRIDS = [
  [29, 17],
  [32, 20],
  [40, 22],
  [48, 27],
  [26, 16],
];

function playing(cols = 32, rows = 20, map = 'maze') {
  return new Game({ cols, rows, map, seed: 1, screen: null });
}

describe('Game: demos', () => {
  it('lists one demo per guide tab except "how the search works"', () => {
    assert.deepEqual(DemoCatalog.ids(), ['astar', 'dijkstra', 'greedy', 'heuristics', 'costs']);
    assert.equal(DemoCatalog.has('search'), false);
  });

  it('each demo loads its map and applies every search setting', () => {
    const expected = {
      astar: { map: 'u', strategy: 'astar', heuristic: 'manhattan', diagonal: false, adjustHeuristic: true },
      dijkstra: { map: 'empty', strategy: 'dijkstra', heuristic: 'manhattan', diagonal: false, adjustHeuristic: true },
      greedy: { map: 'u', strategy: 'greedy', heuristic: 'manhattan', diagonal: true, adjustHeuristic: true },
      heuristics: { map: 'empty', strategy: 'astar', heuristic: 'euclidean', diagonal: true, adjustHeuristic: true },
      costs: { map: 'city', strategy: 'astar', heuristic: 'manhattan', diagonal: false, adjustHeuristic: false },
    };
    for (const [id, want] of Object.entries(expected)) {
      const game = playing();
      // Settings the demo must override, whatever the player had chosen.
      game.setSetting('strategy', id === 'greedy' ? 'dijkstra' : 'greedy');
      game.setSetting('heuristic', want.heuristic === 'euclidean' ? 'manhattan' : 'euclidean');
      game.setSetting('diagonal', !want.diagonal);
      game.setSetting('adjustHeuristic', !want.adjustHeuristic);
      game.playDemo(id);
      const { settings, map } = game.snapshot();
      assert.equal(map, want.map, id);
      for (const key of ['strategy', 'heuristic', 'diagonal', 'adjustHeuristic']) assert.equal(settings[key], want[key], `${id}.${key}`);
    }
  });

  it('leaves the wave speed and the other settings alone', () => {
    const game = playing();
    game.setSetting('waveDurationMs', game.getSetting('waveDurationMs') === 0 ? 300 : 0);
    const before = { ...game.snapshot().settings };
    game.playDemo('costs');
    const after = game.snapshot().settings;
    for (const key of ['waveDurationMs', 'creative', 'cellSize', 'theme', 'sfxVolume', 'musicEnabled']) assert.equal(after[key], before[key], key);
  });

  it('closes every screen and runs, from the title screen or from a light pause', () => {
    const fromTitle = new Game({ cols: 32, rows: 20, map: 'maze', seed: 1 });
    fromTitle.openScreen('guide');
    const events = recordEvents(fromTitle);
    fromTitle.playDemo('astar');
    assert.equal(fromTitle.screen, null);
    assert.equal(fromTitle.paused, false);
    assert.deepEqual(events.of('screenChanged').at(-1), { screen: null, previous: 'guide' });
    assert.equal(events.of('resumed').length, 1);

    const fromLightPause = playing();
    fromLightPause.pause();
    fromLightPause.openScreen('menu');
    fromLightPause.openScreen('guide');
    fromLightPause.playDemo('dijkstra');
    assert.equal(fromLightPause.screen, null);
    assert.equal(fromLightPause.paused, false);
  });

  it('starts over on a clean map, with an empty undo history', () => {
    const game = playing();
    game.clearMap();
    assert.equal(game.snapshot().mapDirty, true);
    game.playDemo('greedy');
    const snapshot = game.snapshot();
    assert.equal(snapshot.mapDirty, false);
    assert.equal(snapshot.canUndo, false);
  });

  it('emits demoStarted after the map, the settings and the route are in place', () => {
    const game = playing();
    const order = [];
    for (const event of ['settingsChanged', 'mapLoaded', 'routeChanged', 'resumed', 'demoStarted']) game.on(event, () => order.push(event));
    game.playDemo('greedy');
    assert.equal(order.at(-1), 'demoStarted');
    assert.ok(order.indexOf('mapLoaded') < order.indexOf('demoStarted'));
    assert.ok(order.includes('settingsChanged'));
  });

  it('recomputes the route once, on the demo map', () => {
    const game = playing();
    const events = recordEvents(game);
    game.playDemo('heuristics');
    assert.equal(events.of('routeChanged').length, 1);
    assert.equal(events.of('routeChanged')[0].reason, 'map');
  });

  it('rejects an unknown demo without changing anything', () => {
    const game = playing();
    const before = game.snapshot();
    assert.throws(() => game.playDemo('search'), RangeError);
    assert.equal(game.snapshot().map, before.map);
  });

  it('the narrator explains the demo instead of "game resumed"', () => {
    for (const id of DemoCatalog.ids()) {
      const game = new Game({ cols: 32, rows: 20, map: 'maze', seed: 1 });
      game.openScreen('guide');
      game.playDemo(id);
      assert.equal(game.snapshot().narrator.kind, 'demo', id);
    }
  });
});

describe('Game: the demos show their lesson', () => {
  it('greedy pays more than A* behind the U wall with diagonals, on wide screens', () => {
    for (const [cols, rows] of WIDE_GRIDS) {
      const game = playing(cols, rows);
      game.playDemo('greedy');
      const { astar, greedy } = game.snapshot().scoreboard;
      assert.ok(greedy.cost > astar.cost + 1e-9, `${cols}x${rows}: greedy ${greedy.cost} vs A* ${astar.cost}`);
      assert.match(game.snapshot().narrator.text, /paga mais/, `${cols}x${rows}`);
    }
  });

  it('on a narrow portrait grid, where greedy ties with A*, the narrator says so instead', () => {
    const game = playing(10, 21);
    game.playDemo('greedy');
    const { astar, greedy } = game.snapshot().scoreboard;
    assert.equal(greedy.cost, astar.cost);
    assert.match(game.snapshot().narrator.text, /empatou/);
  });

  it('with the unadjusted guess, A* misses the cheapest route in the city', () => {
    for (const [cols, rows] of [...WIDE_GRIDS, [10, 21], [13, 28]]) {
      const game = playing(cols, rows);
      game.playDemo('costs');
      const { astar, dijkstra } = game.snapshot().scoreboard;
      assert.ok(astar.cost > dijkstra.cost + 1e-9, `${cols}x${rows}: A* ${astar.cost} vs Dijkstra ${dijkstra.cost}`);
    }
  });

  it('Dijkstra examines more cells than A* on the empty map, for the same cost', () => {
    const game = playing();
    game.playDemo('dijkstra');
    const { astar, dijkstra } = game.snapshot().scoreboard;
    assert.equal(dijkstra.cost, astar.cost);
    assert.ok(dijkstra.visited > astar.visited);
  });
});
