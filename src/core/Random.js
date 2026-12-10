/**
 * Deterministic Park–Miller pseudo-random generator. The core never calls
 * Math.random so that maps and flag spawns are reproducible from a seed.
 */
export class Random {
  #state;

  constructor(seed = 1) {
    const s = Math.floor(Math.abs(seed)) % 2147483647;
    this.#state = s === 0 ? 1 : s;
    // The first outputs of small seeds are tiny (16807 * seed / 2^31): skip them.
    for (let i = 0; i < Random.WARM_UP; i++) this.next();
  }

  static WARM_UP = 3;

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
