import { Grid } from '../Grid.js';
import { Terrain } from '../Terrain.js';
import { MapPreset } from './MapPreset.js';

/**
 * "Labirinto": a maze carved by a recursive backtracker (like the article),
 * plus a few extra openings so there is more than one way through. Rooms sit
 * on the even coordinates and the walls between them are knocked down as the
 * backtracker walks; the explorer starts in a room on the left edge and the
 * flag waits in one on the right edge, both near the middle row.
 */
export class MazeMap extends MapPreset {
  /** Extra walls opened after carving, as a fraction of the number of rooms. */
  static EXTRA_OPENINGS_RATIO = 0.08;

  constructor() {
    super('maze');
  }

  build(cols, rows, rng) {
    const grid = new Grid(cols, rows);
    for (let cell = 0; cell < grid.size; cell++) grid.set(cell, Terrain.WALL);
    const roomCols = (cols + 1) >> 1;
    const roomRows = (rows + 1) >> 1;
    const room = (i, j) => grid.index(i * 2, j * 2);
    const between = (i, j, di, dj) => grid.index(i * 2 + di, j * 2 + dj);

    // Iterative recursive backtracker over the rooms.
    const visited = new Uint8Array(roomCols * roomRows);
    const stack = [[0, 0]];
    visited[0] = 1;
    grid.set(room(0, 0), Terrain.GRASS);
    while (stack.length > 0) {
      const [i, j] = stack.at(-1);
      const options = MazeMap.#DIRECTIONS.filter(([di, dj]) => {
        const ni = i + di;
        const nj = j + dj;
        return ni >= 0 && nj >= 0 && ni < roomCols && nj < roomRows && !visited[nj * roomCols + ni];
      });
      if (options.length === 0) {
        stack.pop();
        continue;
      }
      const [di, dj] = rng.pick(options);
      const ni = i + di;
      const nj = j + dj;
      visited[nj * roomCols + ni] = 1;
      grid.set(between(i, j, di, dj), Terrain.GRASS);
      grid.set(room(ni, nj), Terrain.GRASS);
      stack.push([ni, nj]);
    }

    // Knock down a few walls that still separate two rooms: alternative routes.
    const separators = [];
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const cell = grid.index(x, y);
        if (grid.isWalkable(cell) || (x + y) % 2 === 0) continue;
        const horizontal = x % 2 === 1 && x + 1 < cols;
        const vertical = y % 2 === 1 && y + 1 < rows;
        if (horizontal || vertical) separators.push(cell);
      }
    }
    const openings = Math.min(separators.length, Math.max(2, Math.round(roomCols * roomRows * MazeMap.EXTRA_OPENINGS_RATIO)));
    for (let k = 0; k < openings; k++) {
      const pick = k + rng.int(separators.length - k);
      [separators[k], separators[pick]] = [separators[pick], separators[k]];
      grid.set(separators[k], Terrain.GRASS);
    }

    // Middle rows, like the other presets: the corners sit under the HUD.
    const middle = (roomRows - 1) >> 1;
    const start = room(0, middle);
    const goal = room(roomCols - 1, roomRows - 1 - middle);
    return { grid, start, goal };
  }

  static #DIRECTIONS = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
}
