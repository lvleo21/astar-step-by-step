import { Terrain, TerrainCatalog } from './Terrain.js';

/** Orthogonal steps, in the order neighbours are expanded. */
export const ORTHOGONAL = Object.freeze([
  Object.freeze([1, 0]),
  Object.freeze([-1, 0]),
  Object.freeze([0, 1]),
  Object.freeze([0, -1]),
]);

/** Diagonal steps, expanded after the orthogonal ones. */
export const DIAGONAL = Object.freeze([
  Object.freeze([1, 1]),
  Object.freeze([1, -1]),
  Object.freeze([-1, 1]),
  Object.freeze([-1, -1]),
]);

/**
 * Rectangular tile map. Cells are addressed by a flat index (y * cols + x).
 * Movement rules shared by the Pathfinder and the player live here so both
 * always agree: entering a cell costs its terrain cost (× √2 diagonally) and
 * a diagonal step may not cut the corner of a wall.
 */
export class Grid {
  #cells;

  /**
   * @param {number} cols
   * @param {number} rows
   * @param {Uint8Array} [cells] terrain ids, length cols*rows (copied)
   */
  constructor(cols, rows, cells) {
    if (!Number.isInteger(cols) || !Number.isInteger(rows) || cols < 1 || rows < 1) {
      throw new RangeError(`Invalid grid size ${cols}x${rows}`);
    }
    this.cols = cols;
    this.rows = rows;
    this.#cells = cells ? Uint8Array.from(cells) : new Uint8Array(cols * rows).fill(Terrain.GRASS);
    if (this.#cells.length !== cols * rows) throw new RangeError('cells length does not match grid size');
  }

  get size() {
    return this.cols * this.rows;
  }

  index(x, y) {
    return y * this.cols + x;
  }

  x(index) {
    return index % this.cols;
  }

  y(index) {
    return Math.floor(index / this.cols);
  }

  inBounds(x, y) {
    return x >= 0 && y >= 0 && x < this.cols && y < this.rows;
  }

  get(index) {
    return this.#cells[index];
  }

  set(index, terrain) {
    TerrainCatalog.info(terrain);
    this.#cells[index] = terrain;
  }

  isWalkable(index) {
    return TerrainCatalog.isWalkable(this.#cells[index]);
  }

  /** Cost to enter `index` from an adjacent cell. */
  enterCost(index, diagonal = false) {
    const cost = TerrainCatalog.cost(this.#cells[index]);
    return diagonal ? cost * Math.SQRT2 : cost;
  }

  /** Lowest finite terrain cost present on the map (1 for an all-wall map). */
  minCost() {
    let min = Infinity;
    for (const terrain of new Set(this.#cells)) {
      const cost = TerrainCatalog.cost(terrain);
      if (cost < min) min = cost;
    }
    return Number.isFinite(min) ? min : 1;
  }

  /**
   * Target of a single step from `from` by (dx, dy), or -1 when the step is
   * not allowed (out of bounds, into a wall, or cutting a wall corner).
   */
  stepTarget(from, dx, dy) {
    const x = this.x(from) + dx;
    const y = this.y(from) + dy;
    if (!this.inBounds(x, y)) return -1;
    const to = this.index(x, y);
    if (!this.isWalkable(to)) return -1;
    if (dx !== 0 && dy !== 0) {
      const sideA = this.index(this.x(from) + dx, this.y(from));
      const sideB = this.index(this.x(from), this.y(from) + dy);
      if (!this.isWalkable(sideA) || !this.isWalkable(sideB)) return -1;
    }
    return to;
  }

  /**
   * Walkable neighbours of `index`.
   * @returns {{index: number, cost: number}[]}
   */
  neighbors(index, { diagonal = false } = {}) {
    const result = [];
    const steps = diagonal ? [...ORTHOGONAL, ...DIAGONAL] : ORTHOGONAL;
    for (const [dx, dy] of steps) {
      const to = this.stepTarget(index, dx, dy);
      if (to >= 0) result.push({ index: to, cost: this.enterCost(to, dx !== 0 && dy !== 0) });
    }
    return result;
  }

  /** Read-only view of the raw terrain ids (do not mutate). */
  cells() {
    return this.#cells;
  }

  clone() {
    return new Grid(this.cols, this.rows, this.#cells);
  }
}
