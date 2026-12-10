import { Grid } from '../src/core/Grid.js';
import { Terrain } from '../src/core/Terrain.js';

/**
 * ASCII legend for test maps. Extend it when new terrains are added.
 * S = explorer start (grass), G = flag/goal (grass).
 * ~ = mud (5), : = sand (2), w = water (3), = = road (0.5).
 */
export const LEGEND = Object.freeze({
  '.': Terrain.GRASS,
  '#': Terrain.WALL,
  '~': Terrain.MUD,
  ':': Terrain.SAND,
  w: Terrain.WATER,
  '=': Terrain.ROAD,
  S: Terrain.GRASS,
  G: Terrain.GRASS,
});

/**
 * Build a grid from rows of characters.
 * @param {string[]} rows
 * @returns {{grid: Grid, start: number, goal: number}}
 */
export function parseMap(rows) {
  const cols = rows[0].length;
  const grid = new Grid(cols, rows.length);
  let start = -1;
  let goal = -1;
  rows.forEach((line, y) => {
    if (line.length !== cols) throw new Error(`Row ${y} has length ${line.length}, expected ${cols}`);
    [...line].forEach((ch, x) => {
      if (!(ch in LEGEND)) throw new Error(`Unknown map character "${ch}"`);
      const i = grid.index(x, y);
      grid.set(i, LEGEND[ch]);
      if (ch === 'S') start = i;
      if (ch === 'G') goal = i;
    });
  });
  return { grid, start, goal };
}

/** Collect every event a Game emits, as [type, payload] pairs. */
export function recordEvents(game) {
  const events = [];
  game.onAny((type, payload) => events.push([type, payload]));
  return {
    all: events,
    of: (type) => events.filter(([t]) => t === type).map(([, p]) => p),
    clear: () => events.splice(0),
  };
}
