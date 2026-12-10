/** Keyboard directions as grid steps. */
export const Direction = Object.freeze({
  up: Object.freeze([0, -1]),
  down: Object.freeze([0, 1]),
  left: Object.freeze([-1, 0]),
  right: Object.freeze([1, 0]),
});

/**
 * Tile-by-tile movement of the explorer. Crossing a cell takes
 * baseStepMs × the cost of entering it, so mud feels slow and roads fast.
 * The logical cell only changes when the explorer arrives.
 */
export class PlayerMotion {
  #held = [];
  #tap = null;
  #bumpedFor = null;

  /**
   * @param {number} cell starting cell
   * @param {object} [options]
   * @param {number} [options.baseStepMs]
   */
  constructor(cell, { baseStepMs = 130 } = {}) {
    this.baseStepMs = baseStepMs;
    this.cell = cell;
    this.target = -1;
    this.elapsed = 0;
    this.duration = 0;
  }

  get moving() {
    return this.target !== -1;
  }

  /** Travel progress towards `target`, 0..1 (0 when idle). */
  get progress() {
    return this.moving ? Math.min(1, this.elapsed / this.duration) : 0;
  }

  /** Directions currently held, oldest first. */
  get held() {
    return [...this.#held];
  }

  press(direction) {
    PlayerMotion.#assertDirection(direction);
    if (!this.#held.includes(direction)) this.#held.push(direction);
    this.#tap = direction;
    this.#bumpedFor = null;
  }

  release(direction) {
    this.#held = this.#held.filter((d) => d !== direction);
    this.#bumpedFor = null;
  }

  releaseAll() {
    this.#held = [];
    this.#tap = null;
    this.#bumpedFor = null;
  }

  /** Move instantly to `cell`, cancelling any travel in progress. */
  teleport(cell) {
    this.cell = cell;
    this.target = -1;
    this.elapsed = 0;
    this.duration = 0;
  }

  /**
   * Advance time. Leftover time after an arrival is carried into the next step.
   * @param {number} dt milliseconds
   * @param {import('./Grid.js').Grid} grid
   * @param {{diagonal?: boolean}} [options]
   * @returns {Array<{type: 'moved', from: number, to: number} | {type: 'bumped', cell: number, direction: string}>}
   */
  update(dt, grid, { diagonal = false } = {}) {
    const events = [];
    let remaining = dt;
    for (let guard = 0; guard < 1000; guard++) {
      if (this.moving) {
        const need = this.duration - this.elapsed;
        if (remaining < need) {
          this.elapsed += remaining;
          break;
        }
        remaining -= need;
        const from = this.cell;
        this.cell = this.target;
        this.target = -1;
        this.elapsed = 0;
        this.duration = 0;
        events.push({ type: 'moved', from, to: this.cell });
        continue;
      }
      if (!this.#startStep(grid, diagonal, events)) break;
      if (remaining <= 0) break;
    }
    return events;
  }

  /** Try to begin crossing into the next cell. @returns {boolean} started */
  #startStep(grid, diagonal, events) {
    const intent = this.#intent(diagonal);
    if (!intent) return false;
    let to = grid.stepTarget(this.cell, intent.dx, intent.dy);
    let isDiagonal = intent.dx !== 0 && intent.dy !== 0;
    if (to < 0 && isDiagonal) {
      // Diagonal blocked: fall back to the most recently pressed direction.
      const [dx, dy] = Direction[intent.last];
      to = grid.stepTarget(this.cell, dx, dy);
      isDiagonal = false;
    }
    this.#tap = null;
    if (to < 0) {
      if (this.#bumpedFor !== intent.key) {
        this.#bumpedFor = intent.key;
        events.push({ type: 'bumped', cell: this.cell, direction: intent.last });
      }
      return false;
    }
    this.#bumpedFor = null;
    this.target = to;
    this.elapsed = 0;
    this.duration = this.baseStepMs * grid.enterCost(to, isDiagonal);
    return true;
  }

  /** Direction to walk now: held keys win; a quick tap still walks one cell. */
  #intent(diagonal) {
    const held = this.#held.length ? this.#held : this.#tap ? [this.#tap] : [];
    if (!held.length) return null;
    const last = held[held.length - 1];
    let [dx, dy] = Direction[last];
    if (diagonal) {
      // Combine with the most recent held key on the other axis.
      for (let i = held.length - 2; i >= 0; i--) {
        const [ox, oy] = Direction[held[i]];
        if (dx === 0 && ox !== 0) {
          dx = ox;
          break;
        }
        if (dy === 0 && oy !== 0) {
          dy = oy;
          break;
        }
      }
    }
    return { dx, dy, last, key: `${dx},${dy}` };
  }

  static #assertDirection(direction) {
    if (!Object.hasOwn(Direction, direction)) throw new RangeError(`Unknown direction: ${direction}`);
  }
}
