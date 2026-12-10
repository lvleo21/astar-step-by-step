import { GridLayout } from './GridLayout.js';
import { ResizeNotice } from './ResizeNotice.js';

/**
 * Keeps the grid fitted to the window. Window resizes and cellSize changes
 * are debounced, then the grid size is recomputed (GridLayout.fit):
 * - same size: nothing to do;
 * - clean map: the current ready-made map is rebuilt at once (Game.resize);
 * - drawn map: the drawing is kept (the renderer stretches it) and a
 *   ResizeNotice offers "Refazer mapa" or "Manter".
 * A map loaded at a stale size (e.g. picked after "Manter") is refitted
 * right away, since a freshly loaded map is clean.
 */
export class ResizeController {
  static DEBOUNCE_MS = 250;

  #game;
  #viewport;
  #delayMs;
  #notice;
  #timer = null;
  #onResize = () => this.schedule();

  /**
   * @param {import('../core/Game.js').Game} game
   * @param {HTMLElement} container where the notice lives
   * @param {{viewport?: Window, delayMs?: number}} [options]
   */
  constructor(game, container, { viewport = window, delayMs = ResizeController.DEBOUNCE_MS } = {}) {
    this.#game = game;
    this.#viewport = viewport;
    this.#delayMs = delayMs;
    this.#notice = new ResizeNotice(container, { onRebuild: () => this.rebuild(), onKeep: () => this.keep() });
  }

  attach() {
    this.#viewport.addEventListener('resize', this.#onResize);
    this.#game.on('settingsChanged', ({ key }) => {
      if (key === 'cellSize') this.schedule();
    });
    this.#game.on('mapLoaded', () => {
      // Defer: a rebuild from inside mapLoaded would nest map loads.
      if (!this.#fits()) queueMicrotask(() => this.check());
    });
    this.check();
    return this;
  }

  get notice() {
    return this.#notice;
  }

  /** Grid size that fills the window with the current cell size. */
  target() {
    return GridLayout.fit(this.#viewport.innerWidth, this.#viewport.innerHeight, this.#game.getSetting('cellSize'));
  }

  /** Check again after the debounce delay (restarted by every call). */
  schedule() {
    clearTimeout(this.#timer);
    this.#timer = setTimeout(() => {
      this.#timer = null;
      this.check();
    }, this.#delayMs);
  }

  /**
   * Compare the grid with the window now and act on it.
   * @returns {'unchanged'|'rebuilt'|'asked'}
   */
  check() {
    const target = this.target();
    if (this.#fits(target)) {
      this.#notice.hide();
      return 'unchanged';
    }
    if (!this.#game.snapshot().mapDirty) {
      this.#rebuildAt(target);
      return 'rebuilt';
    }
    this.#notice.show(target);
    return 'asked';
  }

  /** "Refazer mapa": rebuild the current preset at the size the window asks for now. */
  rebuild() {
    const target = this.target();
    if (!this.#fits(target)) this.#rebuildAt(target);
    this.#notice.hide();
  }

  /** "Manter": keep the drawing, stretched to the window, until the next change. */
  keep() {
    this.#notice.hide();
  }

  #rebuildAt({ cols, rows }) {
    this.#notice.hide();
    this.#game.resize(cols, rows);
  }

  #fits(target = this.target()) {
    const { cols, rows } = this.#game.snapshot();
    return cols === target.cols && rows === target.rows;
  }
}
