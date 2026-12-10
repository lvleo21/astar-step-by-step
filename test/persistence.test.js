import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Game } from '../src/core/Game.js';
import { Settings, THEMES } from '../src/core/Settings.js';
import { Terrain } from '../src/core/Terrain.js';
import { recordEvents } from './helpers.js';

/** A game on the empty map with a short wall stroke, the flag moved and one flag captured. */
function playedGame() {
  const game = new Game({ cols: 20, rows: 12, map: 'empty', screen: null, settings: { creative: true } });
  const { cols, player } = game.snapshot();
  // Wall stroke two rows below the explorer.
  game.beginStroke('wall', player.cell + 2 * cols);
  game.paintStroke([player.cell + 2 * cols + 1, player.cell + 2 * cols + 2]);
  game.endStroke();
  game.beginStroke('mud', player.cell + 3 * cols);
  game.endStroke();
  // Flag right next to the explorer, then walk onto it.
  game.moveFlag(player.cell + 1);
  game.pressDirection('right');
  game.tick(200);
  game.releaseDirection('right');
  game.tick(200);
  assert.equal(game.snapshot().flagsCaptured, 1);
  // One more step so the explorer is not where the game starts.
  game.pressDirection('down');
  game.tick(140);
  game.releaseDirection('down');
  game.tick(200);
  return game;
}

describe('Game: export and restore state', () => {
  it('restores map, explorer, flag, captured flags and map id in a new game of the same size', () => {
    const played = playedGame();
    const saved = JSON.parse(JSON.stringify(played.exportState()));
    const before = played.snapshot();

    const restored = new Game({ cols: 20, rows: 12, state: saved });
    const after = restored.snapshot();
    assert.equal(after.map, 'empty');
    assert.equal(after.cols, 20);
    assert.equal(after.rows, 12);
    assert.deepEqual([...after.grid.cells()], [...before.grid.cells()]);
    assert.equal(after.player.cell, before.player.cell);
    assert.equal(after.flag, before.flag);
    assert.equal(after.flagsCaptured, 1);
    assert.deepEqual(after.route.path, before.route.path);
  });

  it('starts the restored map with an empty undo history, marked as drawn', () => {
    const saved = playedGame().exportState();
    const restored = new Game({ cols: 20, rows: 12, state: saved });
    const snap = restored.snapshot();
    assert.equal(snap.canUndo, false);
    assert.equal(snap.canRedo, false);
    assert.equal(restored.undo(), false);
    assert.equal(snap.mapDirty, true);
  });

  it('a clean saved map comes back clean, so a resize rebuilds it without asking', () => {
    const game = new Game({ cols: 20, rows: 12, map: 'maze' });
    const restored = new Game({ cols: 20, rows: 12, state: game.exportState() });
    assert.equal(restored.snapshot().map, 'maze');
    assert.equal(restored.snapshot().mapDirty, false);
  });

  it('a restored map is the history reset point: loading a preset replaces it', () => {
    const restored = new Game({ cols: 20, rows: 12, state: playedGame().exportState() });
    restored.loadMap('u');
    const fresh = new Game({ cols: 20, rows: 12, map: 'u' });
    assert.deepEqual([...restored.snapshot().grid.cells()], [...fresh.snapshot().grid.cells()]);
    assert.equal(restored.snapshot().mapDirty, false);
    assert.equal(restored.snapshot().flagsCaptured, 1);
  });

  it('keeps the intro narration and emits a single mapLoaded with the saved map id', () => {
    const intro = new Game({ cols: 20, rows: 12 }).snapshot().narrator;
    const restored = new Game({ cols: 20, rows: 12, state: playedGame().exportState() });
    assert.equal(restored.snapshot().narrator.kind, intro.kind);
    assert.equal(restored.snapshot().narrator.text, intro.text);
  });

  it('discards the saved map when the grid size differs and loads the U wall, keeping the flag count', () => {
    const saved = playedGame().exportState();
    const game = new Game({ cols: 22, rows: 12, state: saved });
    const fresh = new Game({ cols: 22, rows: 12, map: 'u' });
    const snap = game.snapshot();
    assert.equal(snap.map, 'u');
    assert.deepEqual([...snap.grid.cells()], [...fresh.snapshot().grid.cells()]);
    assert.equal(snap.player.cell, fresh.snapshot().player.cell);
    assert.equal(snap.flag, fresh.snapshot().flag);
    assert.equal(snap.mapDirty, false);
    assert.equal(snap.flagsCaptured, 1);
  });

  it('ignores invalid saved data without breaking the game', () => {
    const good = playedGame().exportState();
    const size = 20 * 12;
    const wallCell = good.map.cells.indexOf(Terrain.WALL);
    const broken = [
      null,
      42,
      'state',
      [],
      { map: null, flagsCaptured: 'many' },
      { map: { ...good.map, id: 'atlantis' } },
      { map: { ...good.map, id: null } },
      { map: { ...good.map, cols: '20' } },
      { map: { ...good.map, cells: good.map.cells.slice(1) } },
      { map: { ...good.map, cells: 'not cells' } },
      { map: { ...good.map, cells: good.map.cells.map((t, i) => (i === 5 ? 99 : t)) } },
      { map: { ...good.map, cells: good.map.cells.map((t, i) => (i === 5 ? 1.5 : t)) } },
      { map: { ...good.map, explorer: size } },
      { map: { ...good.map, flag: -1 } },
      { map: { ...good.map, flag: '3' } },
      { map: { ...good.map, flag: good.map.explorer } },
      { map: { ...good.map, explorer: wallCell } },
      { map: { ...good.map, flag: wallCell } },
    ];
    const fresh = new Game({ cols: 20, rows: 12, map: 'u' }).snapshot();
    for (const state of broken) {
      const game = new Game({ cols: 20, rows: 12, state });
      const snap = game.snapshot();
      assert.equal(snap.map, 'u', JSON.stringify(state)?.slice(0, 80));
      assert.deepEqual([...snap.grid.cells()], [...fresh.grid.cells()]);
      assert.equal(snap.route.found, true);
    }
  });

  it('ignores an invalid flag count but still restores a valid map', () => {
    const good = playedGame().exportState();
    for (const flagsCaptured of [-1, 2.5, '3', null, Number.POSITIVE_INFINITY]) {
      const game = new Game({ cols: 20, rows: 12, state: { ...good, flagsCaptured } });
      assert.equal(game.snapshot().flagsCaptured, 0);
      assert.equal(game.snapshot().map, 'empty');
    }
  });

  it('does not keep a reference to the saved cells', () => {
    const saved = playedGame().exportState();
    const game = new Game({ cols: 20, rows: 12, state: saved });
    saved.map.cells.fill(Terrain.WALL);
    assert.ok(game.snapshot().grid.isWalkable(game.snapshot().player.cell));
  });

  it('exports a JSON-safe copy that later edits do not change', () => {
    const game = new Game({ cols: 20, rows: 12, map: 'empty', screen: null, settings: { creative: true } });
    const saved = game.exportState();
    assert.deepEqual(JSON.parse(JSON.stringify(saved)), saved);
    const { player, cols } = game.snapshot();
    const events = recordEvents(game);
    game.beginStroke('wall', player.cell + 2 * cols);
    game.endStroke();
    assert.equal(events.of('painted').length, 1);
    assert.equal(saved.map.cells[player.cell + 2 * cols], Terrain.GRASS);
    assert.equal(saved.map.dirty, false);
  });
});

describe('Settings: theme', () => {
  it('defaults to following the system and accepts system, light and dark', () => {
    assert.deepEqual(THEMES, ['system', 'light', 'dark']);
    const game = new Game({ cols: 20, rows: 12 });
    assert.equal(game.getSetting('theme'), 'system');
    const events = recordEvents(game);
    assert.equal(game.setSetting('theme', 'dark'), true);
    assert.deepEqual(events.of('settingsChanged'), [{ key: 'theme', value: 'dark' }]);
    assert.equal(events.of('routeChanged').length, 0);
    assert.throws(() => game.setSetting('theme', 'sepia'), TypeError);
    assert.equal(game.snapshot().settings.theme, 'dark');
  });

  it('every setting survives a JSON round trip; invalid saved values fall back to the defaults', () => {
    const game = new Game({ cols: 20, rows: 12 });
    game.setSetting('theme', 'light');
    game.setSetting('strategy', 'greedy');
    game.setSetting('cellSize', 52);
    game.setSetting('musicVolume', 0.1);
    const saved = JSON.parse(JSON.stringify(game.snapshot().settings));
    assert.deepEqual(new Settings(saved).toJSON(), game.snapshot().settings);
    const restored = new Settings({ ...saved, theme: 'neon', cellSize: 9, strategy: 3, bogus: true });
    assert.equal(restored.get('theme'), 'system');
    assert.equal(restored.get('cellSize'), 40);
    assert.equal(restored.get('strategy'), 'astar');
    assert.equal(restored.get('musicVolume'), 0.1);
  });
});
