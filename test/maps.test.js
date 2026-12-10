import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Game } from '../src/core/Game.js';
import { MapCatalog } from '../src/core/maps/MapCatalog.js';
import { Terrain } from '../src/core/Terrain.js';
import { recordEvents } from './helpers.js';

const SIZES = [
  [MapCatalog.MIN_COLS, MapCatalog.MIN_ROWS],
  [9, 7],
  [17, 21],
  [29, 17],
  [48, 27],
  [64, 36],
  [120, 70],
];

const cellsOf = (game) => [...game.snapshot().grid.cells()];

describe('Ready-made maps: catalog', () => {
  it('lists the seven presets in the panel order', () => {
    assert.deepEqual(MapCatalog.ids(), ['u', 'maze', 'swamp', 'empty', 'city', 'beach', 'random']);
  });
});

describe('Ready-made maps: every preset is playable', () => {
  for (const id of MapCatalog.ids()) {
    it(`${id}: explorer and flag on distinct walkable, mutually reachable cells at every grid size`, () => {
      const seeds = id === 'random' ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] : [1, 7];
      for (const [cols, rows] of SIZES) {
        for (const seed of seeds) {
          const label = `${id} ${cols}x${rows} seed ${seed}`;
          const snap = new Game({ cols, rows, map: id, seed }).snapshot();
          assert.equal(snap.map, id);
          assert.equal(snap.cols, cols, label);
          assert.equal(snap.rows, rows, label);
          assert.ok(snap.grid.isWalkable(snap.player.cell), `${label}: explorer on a walkable cell`);
          assert.ok(snap.grid.isWalkable(snap.flag), `${label}: flag on a walkable cell`);
          assert.notEqual(snap.player.cell, snap.flag, label);
          assert.equal(snap.route.found, true, `${label}: flag reachable`);
        }
      }
    });
  }

  it('A* finds the same optimal cost as Dijkstra on every preset', () => {
    for (const id of MapCatalog.ids()) {
      const game = new Game({ cols: 29, rows: 17, map: id, seed: 5 });
      const astar = game.snapshot().route.cost;
      game.setSetting('strategy', 'dijkstra');
      assert.ok(Math.abs(game.snapshot().route.cost - astar) < 1e-9, id);
    }
  });
});

describe('Ready-made maps: what each one is about', () => {
  const terrainsOf = (id) => new Set(new Game({ cols: 29, rows: 17, map: id, seed: 3 }).snapshot().grid.cells());

  it('the maze is mostly walls with grass corridors and a long winding route', () => {
    const snap = new Game({ cols: 29, rows: 17, map: 'maze', seed: 3 }).snapshot();
    const walls = [...snap.grid.cells()].filter((t) => t === Terrain.WALL).length;
    assert.ok(walls > snap.grid.size * 0.3, `${walls} walls`);
    const straight = Math.abs(snap.grid.x(snap.flag) - snap.grid.x(snap.player.cell)) + Math.abs(snap.grid.y(snap.flag) - snap.grid.y(snap.player.cell));
    assert.ok(snap.route.cost > straight, 'the route winds');
  });

  it('the maze has more than one way through (extra openings)', () => {
    // A perfect maze on R rooms has R - 1 passages; openings add more.
    const { grid } = new Game({ cols: 29, rows: 17, map: 'maze', seed: 3 }).snapshot();
    const rooms = 15 * 9;
    let passages = 0;
    for (let cell = 0; cell < grid.size; cell++) {
      const x = grid.x(cell);
      const y = grid.y(cell);
      if ((x + y) % 2 === 1 && grid.isWalkable(cell)) passages++;
    }
    assert.ok(passages > rooms - 1, `${passages} passages for ${rooms} rooms`);
  });

  it('the city has wall blocks, road streets and grass', () => {
    const terrains = terrainsOf('city');
    for (const t of [Terrain.WALL, Terrain.ROAD, Terrain.GRASS]) assert.ok(terrains.has(t));
  });

  it('the city makes A* miss the cheaper road route when the guess is not adjusted', () => {
    for (const [cols, rows] of SIZES) {
      for (const seed of [1, 2, 3]) {
        const game = new Game({ cols, rows, map: 'city', seed });
        const optimal = game.snapshot().route.cost;
        game.setSetting('adjustHeuristic', false);
        assert.ok(game.snapshot().route.cost > optimal + 1e-9, `${cols}x${rows} seed ${seed}`);
      }
    }
  });

  it('the beach has sand, shallow water and a mud shortcut', () => {
    const terrains = terrainsOf('beach');
    for (const t of [Terrain.SAND, Terrain.WATER, Terrain.MUD]) assert.ok(terrains.has(t));
  });

  it('the random map mixes terrains and walls', () => {
    const terrains = terrainsOf('random');
    for (const t of [Terrain.GRASS, Terrain.WALL, Terrain.ROAD]) assert.ok(terrains.has(t));
    assert.ok(terrains.size >= 5, `${terrains.size} terrains`);
  });
});

describe('Ready-made maps: seeds', () => {
  for (const id of MapCatalog.ids()) {
    it(`${id}: the same seed builds the same map`, () => {
      const a = new Game({ cols: 29, rows: 17, map: id, seed: 11 });
      const b = new Game({ cols: 29, rows: 17, map: id, seed: 11 });
      assert.deepEqual(cellsOf(a), cellsOf(b));
      assert.equal(a.snapshot().player.cell, b.snapshot().player.cell);
      assert.equal(a.snapshot().flag, b.snapshot().flag);
    });
  }

  it('reloading a fixed preset rebuilds the same map', () => {
    const game = new Game({ cols: 29, rows: 17, map: 'maze', seed: 4 });
    const first = cellsOf(game);
    game.loadMap('city');
    game.loadMap('maze');
    assert.deepEqual(cellsOf(game), first);
  });

  it('"random" builds a different map on every load', () => {
    const game = new Game({ cols: 29, rows: 17, seed: 2 });
    game.loadMap('random');
    const first = cellsOf(game);
    game.loadMap('random');
    const second = cellsOf(game);
    game.loadMap('random');
    const third = cellsOf(game);
    assert.notDeepEqual(first, second);
    assert.notDeepEqual(second, third);
  });

  it('the sequence of "random" maps is reproducible from the Game seed', () => {
    const play = () => {
      const game = new Game({ cols: 29, rows: 17, seed: 9 });
      const maps = [];
      for (let k = 0; k < 3; k++) {
        game.loadMap('random');
        maps.push(cellsOf(game));
      }
      return maps;
    };
    assert.deepEqual(play(), play());
  });

  it('an explicit seed rebuilds a given "random" map', () => {
    const a = new Game({ cols: 29, rows: 17 });
    const b = new Game({ cols: 29, rows: 17, map: 'swamp' });
    a.loadMap('random', { seed: 77 });
    b.loadMap('random', { seed: 77 });
    assert.deepEqual(cellsOf(a), cellsOf(b));
  });
});

describe('Ready-made maps: loading', () => {
  it('emits mapLoaded and puts the explorer and the flag at the preset positions', () => {
    const game = new Game({ cols: 29, rows: 17, seed: 3 });
    game.pressDirection('up');
    game.tick(130 * 3);
    game.releaseDirection('up');
    const events = recordEvents(game);
    game.loadMap('beach');
    const fresh = new Game({ cols: 29, rows: 17, map: 'beach', seed: 3 }).snapshot();
    const snap = game.snapshot();
    assert.deepEqual(events.of('mapLoaded'), [{ map: 'beach' }]);
    assert.equal(snap.map, 'beach');
    assert.equal(snap.player.cell, fresh.player.cell);
    assert.equal(snap.player.moving, false);
    assert.equal(snap.flag, fresh.flag);
    assert.deepEqual(snap.route.path, fresh.route.path);
  });

  it('keeps the grid size and the paused state', () => {
    const game = new Game({ cols: 33, rows: 19 });
    game.pause();
    game.loadMap('city');
    const snap = game.snapshot();
    assert.equal(snap.paused, true);
    assert.equal(snap.cols, 33);
    assert.equal(snap.rows, 19);
  });

  it('rejects an unknown preset and keeps the current map', () => {
    const game = new Game({ cols: 29, rows: 17 });
    assert.throws(() => game.loadMap('nope'), RangeError);
    assert.equal(game.snapshot().map, 'u');
  });
});
