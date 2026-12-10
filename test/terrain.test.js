import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Game } from '../src/core/Game.js';
import { Grid } from '../src/core/Grid.js';
import { Pathfinder } from '../src/core/Pathfinder.js';
import { Random } from '../src/core/Random.js';
import { Terrain } from '../src/core/Terrain.js';
import { parseMap, recordEvents } from './helpers.js';

function gameFrom(rows, options = {}) {
  const { grid, start, goal } = parseMap(rows);
  return new Game({ grid, start, goal, screen: null, ...options });
}

/** Ticks needed to cross into the first cell to the right, checked to the millisecond. */
function assertStepTakes(rows, ms) {
  const game = gameFrom(rows);
  game.pressDirection('right');
  game.tick(ms - 1);
  assert.equal(game.snapshot().player.cell, 0, `still on the start after ${ms - 1} ms`);
  game.tick(1);
  assert.equal(game.snapshot().player.cell, 1, `arrived after ${ms} ms`);
}

describe('Game: movement speed follows the terrain', () => {
  it('grass takes ~130 ms per cell', () => assertStepTakes(['S...G'], 130));
  it('mud takes ~650 ms per cell', () => assertStepTakes(['S~..G'], 650));
  it('road takes ~65 ms per cell', () => assertStepTakes(['S=..G'], 65));
  it('sand takes ~260 ms per cell', () => assertStepTakes(['S:..G'], 260));
  it('water takes ~390 ms per cell', () => assertStepTakes(['Sw..G'], 390));

  it('holding a direction across mixed terrain adds up the cost of each cell entered', () => {
    const game = gameFrom(['S=~:w.G']);
    game.pressDirection('right');
    // road 65 + mud 650 + sand 260 + water 390 = 1365
    game.tick(1364);
    assert.equal(game.snapshot().player.cell, 3);
    game.tick(1);
    assert.equal(game.snapshot().player.cell, 4);
  });

  it('a diagonal step into mud takes 650 × √2 ms', () => {
    const game = gameFrom(['S.', '.~', '.G'], { settings: { diagonal: true } });
    game.pressDirection('right');
    game.pressDirection('down');
    game.tick(Math.ceil(650 * Math.SQRT2) - 1);
    assert.equal(game.snapshot().player.cell, 0);
    game.tick(1);
    assert.equal(game.snapshot().player.cell, 3);
  });

  it('the logical cell only changes on arrival while wading through mud', () => {
    const game = gameFrom(['S~..G']);
    game.pressDirection('right');
    game.tick(325);
    const { player } = game.snapshot();
    assert.equal(player.cell, 0);
    assert.equal(player.target, 1);
    assert.ok(Math.abs(player.progress - 0.5) < 1e-9);
  });
});

describe('Game: enteredTerrain', () => {
  it('is emitted on arriving at a cell whose terrain differs from the previous one', () => {
    const game = gameFrom(['S~~.G']);
    const events = recordEvents(game);
    game.pressDirection('right');
    game.tick(650 + 650 + 130);
    assert.equal(game.snapshot().player.cell, 3);
    assert.deepEqual(events.of('enteredTerrain'), [
      { cell: 1, terrain: Terrain.MUD, key: 'mud', cost: 5 },
      { cell: 3, terrain: Terrain.GRASS, key: 'grass', cost: 1 },
    ]);
  });

  it('comes right after the matching moved event', () => {
    const game = gameFrom(['Sw.G']);
    const events = recordEvents(game);
    game.pressDirection('right');
    game.tick(390);
    const types = events.all.map(([type]) => type);
    assert.equal(types.indexOf('enteredTerrain'), types.indexOf('moved') + 1);
  });

  it('is not emitted when bumping into a wall', () => {
    const game = gameFrom(['S#..G']);
    const events = recordEvents(game);
    game.pressDirection('right');
    game.tick(500);
    assert.equal(events.of('bumped').length, 1);
    assert.equal(events.of('enteredTerrain').length, 0);
  });
});

describe('Game: swamp map', () => {
  it('loads with the explorer and the flag on grass and a route between them', () => {
    const game = new Game({ cols: 29, rows: 17, map: 'swamp' });
    const snap = game.snapshot();
    assert.equal(snap.map, 'swamp');
    assert.equal(snap.grid.get(snap.player.cell), Terrain.GRASS);
    assert.equal(snap.grid.get(snap.flag), Terrain.GRASS);
    assert.equal(snap.route.found, true);
    assert.ok(snap.grid.cells().includes(Terrain.MUD), 'the swamp has mud');
  });

  it('builds a playable swamp for any grid size', () => {
    for (const [cols, rows] of [[8, 6], [17, 11], [29, 17], [48, 27], [64, 36]]) {
      const snap = new Game({ cols, rows, map: 'swamp', seed: 7 }).snapshot();
      assert.equal(snap.cols, cols);
      assert.equal(snap.rows, rows);
      assert.equal(snap.route.found, true, `${cols}x${rows} has a route`);
    }
  });

  it('is the same map for the same seed', () => {
    const a = new Game({ cols: 29, rows: 17, map: 'swamp', seed: 3 }).snapshot();
    const b = new Game({ cols: 29, rows: 17, map: 'swamp', seed: 3 }).snapshot();
    assert.deepEqual([...a.grid.cells()], [...b.grid.cells()]);
  });

  it('can be loaded over another map and walked on', () => {
    const game = new Game({ cols: 29, rows: 17, screen: null });
    const events = recordEvents(game);
    game.loadMap('swamp');
    assert.deepEqual(events.of('mapLoaded'), [{ map: 'swamp' }]);
    const start = game.snapshot().player.cell;
    game.pressDirection('right');
    game.tick(130);
    assert.equal(game.snapshot().player.cell, start + 1);
  });

  it('routes around the mud lake instead of wading straight through it', () => {
    const { grid, route } = new Game({ cols: 29, rows: 17, map: 'swamp' }).snapshot();
    const mudCells = route.path.filter((cell) => grid.get(cell) === Terrain.MUD).length;
    assert.ok(mudCells <= 1, `route crosses ${mudCells} mud cells`);
  });
});

describe('Pathfinder: terrain costs', () => {
  it('goes around the mud when the detour is cheaper', () => {
    const { grid, start, goal } = parseMap([
      '.....',
      'S~~~G',
      '.....',
    ]);
    const result = Pathfinder.search(grid, start, goal);
    assert.equal(result.cost, 6);
    assert.ok(result.path.every((cell) => grid.get(cell) !== Terrain.MUD));
  });

  it('wades through the mud when going around costs more', () => {
    const { grid, start, goal } = parseMap([
      'S..~..G',
      '...~...',
      '...~...',
      '...~...',
      '.......',
    ]);
    const result = Pathfinder.search(grid, start, goal);
    assert.equal(result.cost, 10);
    assert.ok(result.path.includes(grid.index(3, 0)));
    assert.equal(Pathfinder.search(grid, start, goal, { strategy: 'dijkstra' }).cost, 10);
  });

  it('weighs the terrain of the destination cell, not of the cell left behind', () => {
    const { grid, start, goal } = parseMap(['S~G']);
    assert.equal(Pathfinder.search(grid, start, goal).cost, 5 + 1);
    const back = Pathfinder.search(grid, goal, start);
    assert.equal(back.cost, 5 + 1);
  });

  it('scales h by 0.5 when there is road on the map, so A* still finds the optimal route', () => {
    const { grid, start, goal } = parseMap([
      'S.....G',
      '=.....=',
      '=======',
    ]);
    const astar = Pathfinder.search(grid, start, goal);
    assert.equal(astar.heuristic.scale, 0.5);
    assert.equal(astar.cost, 5.5);
    assert.equal(astar.cost, Pathfinder.search(grid, start, goal, { strategy: 'dijkstra' }).cost);
  });

  it('without the adjustment the overestimating guess makes A* miss the road shortcut', () => {
    const { grid, start, goal } = parseMap([
      'S.....G',
      '=.....=',
      '=======',
    ]);
    const unadjusted = Pathfinder.search(grid, start, goal, { adjustHeuristic: false });
    assert.equal(unadjusted.heuristic.scale, 1);
    assert.equal(unadjusted.cost, 6);
  });

  it('A* matches Dijkstra on random maps with every terrain', () => {
    const terrains = [Terrain.GRASS, Terrain.GRASS, Terrain.WALL, Terrain.MUD, Terrain.SAND, Terrain.WATER, Terrain.ROAD];
    const rng = new Random(42);
    for (let round = 0; round < 40; round++) {
      const grid = new Grid(14, 9);
      for (let cell = 0; cell < grid.size; cell++) grid.set(cell, rng.pick(terrains));
      const start = 0;
      const goal = grid.size - 1;
      grid.set(start, Terrain.GRASS);
      grid.set(goal, Terrain.GRASS);
      for (const diagonal of [false, true]) {
        for (const heuristic of ['manhattan', 'euclidean']) {
          const options = { diagonal, heuristic };
          const astar = Pathfinder.search(grid, start, goal, { ...options, strategy: 'astar' });
          const dijkstra = Pathfinder.search(grid, start, goal, { ...options, strategy: 'dijkstra' });
          assert.equal(astar.found, dijkstra.found);
          if (astar.found) assert.ok(Math.abs(astar.cost - dijkstra.cost) < 1e-9, `round ${round} ${JSON.stringify(options)}`);
        }
      }
    }
  });
});
