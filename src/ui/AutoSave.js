/**
 * Saves the game to a GameStorage whenever something worth keeping changes:
 * settings, the map (loads and edits), the explorer's cell, the flag and the
 * captured flags count, and the narrator panel's collapsed state. Writes are
 * throttled (at most one per DELAY_MS, never one per frame) and flushed
 * right away when the page is hidden or closed.
 */
export class AutoSave {
  static DELAY_MS = 500;
  /** Game events after which the saved state may be stale. */
  static EVENTS = Object.freeze(['settingsChanged', 'mapLoaded', 'painted', 'mapCleared', 'undone', 'redone', 'flagMoved', 'moved', 'flagCaptured']);

  #game;
  #storage;
  #narrator;
  #delayMs;
  #timer = null;

  /**
   * @param {import('../core/Game.js').Game} game
   * @param {import('./GameStorage.js').GameStorage} storage
   * @param {{narrator: import('./NarratorPanel.js').NarratorPanel, delayMs?: number}} options
   */
  constructor(game, storage, { narrator, delayMs = AutoSave.DELAY_MS }) {
    this.#game = game;
    this.#storage = storage;
    this.#narrator = narrator;
    this.#delayMs = delayMs;
  }

  attach() {
    for (const event of AutoSave.EVENTS) this.#game.on(event, () => this.schedule());
    this.#narrator.onCollapsedChange(() => this.schedule());
    window.addEventListener('pagehide', () => this.flush());
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') this.flush();
    });
    return this;
  }

  /** Save once the delay has passed (changes in the meantime join this write). */
  schedule() {
    if (this.#timer !== null) return;
    this.#timer = setTimeout(() => this.flush(), this.#delayMs);
  }

  /** Save now. @returns {boolean} whether it was written */
  flush() {
    clearTimeout(this.#timer);
    this.#timer = null;
    return this.#storage.save({
      settings: this.#game.snapshot().settings,
      game: this.#game.exportState(),
      narratorCollapsed: this.#narrator.collapsed,
    });
  }
}
