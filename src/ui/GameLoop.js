/**
 * requestAnimationFrame loop: feeds real elapsed time into Game#tick and
 * renders the resulting snapshot. Long frames (tab in background) are
 * clamped so the explorer never teleports.
 */
export class GameLoop {
  static MAX_FRAME_MS = 100;

  #game;
  #renderer;
  #last = null;
  #frame = 0;
  #running = false;
  #beforeRender = [];

  /**
   * @param {import('../core/Game.js').Game} game
   * @param {import('./CanvasRenderer.js').CanvasRenderer} renderer
   */
  constructor(game, renderer) {
    this.#game = game;
    this.#renderer = renderer;
  }

  /** Run `callback(snapshot, dt, now)` every frame, before rendering (HUD, audio...). */
  onFrame(callback) {
    this.#beforeRender.push(callback);
    return this;
  }

  start() {
    if (this.#running) return;
    this.#running = true;
    this.#last = null;
    this.#frame = requestAnimationFrame((t) => this.#step(t));
  }

  stop() {
    this.#running = false;
    cancelAnimationFrame(this.#frame);
  }

  #step(now) {
    if (!this.#running) return;
    const dt = this.#last === null ? 0 : Math.min(GameLoop.MAX_FRAME_MS, now - this.#last);
    this.#last = now;
    this.#game.tick(dt);
    const snapshot = this.#game.snapshot();
    for (const callback of this.#beforeRender) callback(snapshot, dt, now);
    this.#renderer.render(snapshot, now);
    this.#frame = requestAnimationFrame((t) => this.#step(t));
  }
}
