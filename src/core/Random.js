/**
 * Deterministic Park–Miller pseudo-random generator. The core never calls
 * Math.random so that maps and flag spawns are reproducible from a seed.
 */
export class Random {
  #state;

  constructor(seed = 1) {
    const s = Math.floor(Math.abs(seed)) % 2147483647;
    this.#state = s === 0 ? 1 : s;
  }

  /** @returns {number} float in [0, 1) */
  next() {
    this.#state = (this.#state * 16807) % 2147483647;
    return (this.#state - 1) / 2147483646;
  }

  /** @returns {number} integer in [0, max) */
  int(max) {
    return Math.floor(this.next() * max);
  }

  /** @template T @param {T[]} items @returns {T} */
  pick(items) {
    return items[this.int(items.length)];
  }
}
