import { Direction } from '../core/PlayerMotion.js';

/**
 * Visual "bump" of the explorer when it walks into a wall: a quick push
 * towards the wall that springs back, fed by the Game's bumped event.
 * The animation starts at the first frame drawn after the event.
 */
export class ExplorerJolt {
  static DURATION_MS = 240;
  static AMPLITUDE = 0.16; // fraction of a cell

  #pending = null;
  #direction = null;
  #start = 0;

  /** @param {import('../core/EventEmitter.js').EventEmitter} game */
  constructor(game) {
    game.on('bumped', ({ direction }) => {
      this.#pending = direction;
    });
  }

  /**
   * Pixel offset to add to the explorer this frame.
   * @param {{time: number, geometry: {cellW: number, cellH: number}}} view
   * @returns {{x: number, y: number}}
   */
  offset(view) {
    if (this.#pending) {
      this.#direction = this.#pending;
      this.#pending = null;
      this.#start = view.time;
    }
    if (!this.#direction) return { x: 0, y: 0 };
    const p = (view.time - this.#start) / ExplorerJolt.DURATION_MS;
    if (p >= 1 || p < 0) {
      this.#direction = null;
      return { x: 0, y: 0 };
    }
    const [dx, dy] = Direction[this.#direction];
    const size = Math.min(view.geometry.cellW, view.geometry.cellH);
    // Out towards the wall, back past the rest position, and settle.
    const push = Math.sin(p * Math.PI * 3) * (1 - p) * (1 - p) * ExplorerJolt.AMPLITUDE * size;
    return { x: dx * push, y: dy * push };
  }
}
