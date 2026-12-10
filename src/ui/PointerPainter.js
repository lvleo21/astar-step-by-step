import { CellLine } from './CellLine.js';

/**
 * Turns pointer input on the field into brush strokes, only in creative
 * mode: press starts a stroke with the selected tool, dragging paints (the
 * cells between two pointer samples included, so fast drags skip nothing)
 * and release ends it. Works with mouse, pen and touch. Also tracks the cell
 * under the pointer for the brush preview.
 */
export class PointerPainter {
  #game;
  #renderer;
  #canvas;
  #pointerId = null;
  #lastCell = -1;
  #hoverCell = -1;
  #listeners = {
    pointerdown: (e) => this.#onDown(e),
    pointermove: (e) => this.#onMove(e),
    pointerup: (e) => this.#onUp(e),
    pointercancel: (e) => this.#onUp(e),
    lostpointercapture: (e) => this.#onUp(e),
    pointerleave: () => this.#onLeave(),
  };

  /**
   * @param {import('../core/Game.js').Game} game
   * @param {import('./CanvasRenderer.js').CanvasRenderer} renderer
   * @param {HTMLCanvasElement} canvas
   */
  constructor(game, renderer, canvas) {
    this.#game = game;
    this.#renderer = renderer;
    this.#canvas = canvas;
  }

  attach() {
    for (const [type, listener] of Object.entries(this.#listeners)) this.#canvas.addEventListener(type, listener);
    return this;
  }

  detach() {
    for (const [type, listener] of Object.entries(this.#listeners)) this.#canvas.removeEventListener(type, listener);
  }

  /** Cell under the pointer while creative mode is on, or -1. */
  get hoverCell() {
    return this.#active() ? this.#hoverCell : -1;
  }

  /** Whether a stroke is in progress. */
  get painting() {
    return this.#pointerId !== null;
  }

  /** Sync with the game every frame: painting cursor, and drop a stroke if creative mode was turned off. */
  update(snapshot) {
    const creative = snapshot.settings.creative;
    this.#canvas.classList.toggle('is-creative', creative);
    if (!creative && this.painting) this.#finish();
  }

  #active() {
    return this.#game.getSetting('creative');
  }

  #onDown(event) {
    if (!this.#active() || this.painting || !event.isPrimary || event.button !== 0) return;
    const cell = this.#renderer.cellAtClient(event.clientX, event.clientY);
    if (cell < 0) return;
    event.preventDefault();
    this.#hoverCell = cell;
    if (!this.#game.beginStroke(this.#game.getSetting('tool'), cell)) return;
    this.#pointerId = event.pointerId;
    this.#lastCell = cell;
    this.#canvas.setPointerCapture(event.pointerId);
  }

  #onMove(event) {
    if (this.painting && event.pointerId !== this.#pointerId) return;
    const cell = this.#renderer.cellAtClient(event.clientX, event.clientY);
    if (!this.painting) {
      // Touch has no hover: only show the brush where a finger paints.
      this.#hoverCell = event.pointerType === 'touch' ? -1 : cell;
      return;
    }
    if (cell < 0) return;
    this.#hoverCell = cell;
    if (cell === this.#lastCell) return;
    const cols = this.#renderer.geometry.cols;
    this.#game.paintStroke(CellLine.between(cols, this.#lastCell, cell).slice(1));
    this.#lastCell = cell;
  }

  #onUp(event) {
    if (event.pointerId !== this.#pointerId) return;
    this.#finish();
    if (event.pointerType === 'touch') this.#hoverCell = -1;
  }

  #onLeave() {
    if (!this.painting) this.#hoverCell = -1;
  }

  #finish() {
    const pointerId = this.#pointerId;
    this.#pointerId = null;
    this.#lastCell = -1;
    this.#game.endStroke();
    if (pointerId !== null && this.#canvas.hasPointerCapture(pointerId)) this.#canvas.releasePointerCapture(pointerId);
  }
}
