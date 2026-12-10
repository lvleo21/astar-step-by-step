/**
 * Minimal synchronous event emitter used by the headless core to publish
 * domain events (moved, bumped, routeChanged...) to adapters and tests.
 */
export class EventEmitter {
  #listeners = new Map();

  /**
   * @param {string} type
   * @param {(payload: any) => void} listener
   * @returns {() => void} unsubscribe function
   */
  on(type, listener) {
    if (!this.#listeners.has(type)) this.#listeners.set(type, new Set());
    this.#listeners.get(type).add(listener);
    return () => this.off(type, listener);
  }

  off(type, listener) {
    this.#listeners.get(type)?.delete(listener);
  }

  /** Subscribe to every event; the listener receives (type, payload). */
  onAny(listener) {
    return this.on('*', listener);
  }

  emit(type, payload) {
    for (const listener of this.#listeners.get(type) ?? []) listener(payload);
    for (const listener of this.#listeners.get('*') ?? []) listener(type, payload);
  }
}
