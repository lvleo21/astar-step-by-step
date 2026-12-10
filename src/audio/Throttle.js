/**
 * Lets an action run at most once every `intervalMs`, so a burst of events
 * (a long search wave, a fast brush stroke) does not machine-gun a sound.
 * Pure logic: the caller passes the current time.
 */
export class Throttle {
  #intervalMs;
  #last = -Infinity;

  /** @param {number} intervalMs */
  constructor(intervalMs) {
    if (!(intervalMs >= 0)) throw new RangeError(`Invalid throttle interval: ${intervalMs}`);
    this.#intervalMs = intervalMs;
  }

  /**
   * Whether the action may run at `now`; when it may, `now` is recorded.
   * @param {number} now milliseconds
   */
  allow(now) {
    if (now - this.#last < this.#intervalMs) return false;
    this.#last = now;
    return true;
  }

  /** Forget the last run: the next call is allowed. */
  reset() {
    this.#last = -Infinity;
  }
}
