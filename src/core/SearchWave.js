/**
 * Replays a search trace over time: how many trace steps the animated wave
 * has revealed so far. The whole trace takes `durationMs`, whatever its
 * length, and restart() begins a new wave from step 0 (a new search).
 * stepForward() reveals exactly one more step (step mode); advancing after
 * that carries on from the stepped position at the usual speed.
 * Driven by the injected game clock (advance(dt)); no real timers.
 */
export class SearchWave {
  static DEFAULT_DURATION_MS = 300;

  #durationMs;
  #total = 0;
  #elapsed = 0;
  /** Steps already revealed by stepForward(); time-based progress adds to it. */
  #offset = 0;

  /** @param {{durationMs?: number}} [options] */
  constructor({ durationMs = SearchWave.DEFAULT_DURATION_MS } = {}) {
    if (!(durationMs >= 0)) throw new RangeError(`Invalid wave duration: ${durationMs}`);
    this.#durationMs = durationMs;
  }

  /** Start a new wave over a trace of `total` steps. */
  restart(total) {
    this.#total = total;
    this.#elapsed = 0;
    this.#offset = 0;
  }

  /** @param {number} dt milliseconds */
  advance(dt) {
    if (!(dt > 0) || this.done) return;
    this.#elapsed = this.#durationMs === 0 ? dt : Math.min(this.#durationMs, this.#elapsed + dt);
  }

  /**
   * Reveal exactly one more trace step. A finished wave starts over from the
   * first step. @returns {number} index of the revealed step (-1 for an empty trace)
   */
  stepForward() {
    if (this.#total === 0) return -1;
    const index = this.done ? 0 : this.step;
    this.#offset = index + 1;
    this.#elapsed = 0;
    return index;
  }

  get durationMs() {
    return this.#durationMs;
  }

  /** Change the replay speed; the wave in progress keeps how far it has got. */
  set durationMs(durationMs) {
    if (!(durationMs >= 0)) throw new RangeError(`Invalid wave duration: ${durationMs}`);
    const fraction = this.#durationMs > 0 ? this.#elapsed / this.#durationMs : this.#elapsed > 0 ? 1 : 0;
    this.#durationMs = durationMs;
    this.#elapsed = fraction * durationMs;
  }

  /** Trace length of the current wave. */
  get total() {
    return this.#total;
  }

  /** Number of trace steps revealed (0..total): steps [0, step) are painted. */
  get step() {
    return Math.min(this.#total, this.#offset + this.#stepsFromTime());
  }

  #stepsFromTime() {
    // An instant wave shows everything, except right after a manual step.
    if (this.#durationMs === 0) return this.#offset === 0 || this.#elapsed > 0 ? this.#total : 0;
    if (this.#elapsed >= this.#durationMs) return this.#total;
    return Math.floor((this.#elapsed / this.#durationMs) * this.#total);
  }

  get done() {
    return this.step >= this.#total;
  }

  toJSON() {
    return { step: this.step, total: this.#total, done: this.done };
  }
}
