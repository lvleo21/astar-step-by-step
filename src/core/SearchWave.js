/**
 * Replays a search trace over time: how many trace steps the animated wave
 * has revealed so far. The whole trace takes `durationMs`, whatever its
 * length, and restart() begins a new wave from step 0 (a new search).
 * Driven by the injected game clock (advance(dt)); no real timers.
 */
export class SearchWave {
  static DEFAULT_DURATION_MS = 300;

  #durationMs;
  #total = 0;
  #elapsed = 0;

  /** @param {{durationMs?: number}} [options] */
  constructor({ durationMs = SearchWave.DEFAULT_DURATION_MS } = {}) {
    if (!(durationMs >= 0)) throw new RangeError(`Invalid wave duration: ${durationMs}`);
    this.#durationMs = durationMs;
  }

  /** Start a new wave over a trace of `total` steps. */
  restart(total) {
    this.#total = total;
    this.#elapsed = 0;
  }

  /** @param {number} dt milliseconds */
  advance(dt) {
    if (!(dt > 0) || this.done) return;
    this.#elapsed = Math.min(this.#durationMs, this.#elapsed + dt);
  }

  get durationMs() {
    return this.#durationMs;
  }

  /** Trace length of the current wave. */
  get total() {
    return this.#total;
  }

  /** Number of trace steps revealed (0..total): steps [0, step) are painted. */
  get step() {
    if (this.#durationMs === 0 || this.#elapsed >= this.#durationMs) return this.#total;
    return Math.floor((this.#elapsed / this.#durationMs) * this.#total);
  }

  get done() {
    return this.step >= this.#total;
  }

  toJSON() {
    return { step: this.step, total: this.#total, done: this.done };
  }
}
