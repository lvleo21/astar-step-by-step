/**
 * The "guess of what is left" (h). Distances ignore walls and terrain and are
 * multiplied by `scale`. With scale = the cheapest terrain cost on the map the
 * guess never overestimates, so A* stays optimal (admissible heuristic).
 */
export class Heuristic {
  /**
   * @param {object} options
   * @param {'manhattan'|'euclidean'} [options.kind] manhattan turns octile when diagonal is on
   * @param {boolean} [options.diagonal]
   * @param {number} [options.scale]
   */
  constructor({ kind = 'manhattan', diagonal = false, scale = 1 } = {}) {
    if (!Heuristic.KINDS.includes(kind)) throw new RangeError(`Unknown heuristic: ${kind}`);
    this.kind = kind;
    this.diagonal = diagonal;
    this.scale = scale;
  }

  static KINDS = Object.freeze(['manhattan', 'euclidean']);

  /** Effective name, telling Manhattan and octile apart. */
  get name() {
    if (this.kind === 'euclidean') return 'euclidean';
    return this.diagonal ? 'octile' : 'manhattan';
  }

  /**
   * @param {import('./Grid.js').Grid} grid
   * @param {number} from cell index
   * @param {number} to cell index
   */
  estimate(grid, from, to) {
    const dx = Math.abs(grid.x(from) - grid.x(to));
    const dy = Math.abs(grid.y(from) - grid.y(to));
    let distance;
    if (this.kind === 'euclidean') distance = Math.hypot(dx, dy);
    else if (this.diagonal) distance = Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy);
    else distance = dx + dy;
    return distance * this.scale;
  }
}
