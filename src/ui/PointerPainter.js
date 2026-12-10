import { Tool } from '../core/Tool.js';
import { CellLine } from './CellLine.js';

/**
 * Turns pointer input on the field into brush strokes, only in creative
 * mode: press starts a stroke with the selected tool, dragging paints (the
 * cells between two pointer samples included, so fast drags skip nothing)
 * and release ends it. Works with mouse, pen and touch. Also tracks the cell
 * under the pointer for the brush preview.
 *
 * The other tools route the same gestures elsewhere: with the flag mover,
 * press and drag pick a cell and release moves the flag there (one move per
 * drag); with the magnifier, the cell under the pointer (hovered or pressed)
 * is inspected and nothing is painted.
 */
export class PointerPainter {
  #game;
  #renderer;
  #canvas;
  #pointerId = null;
  #lastCell = -1;
  #hoverCell = -1;
  /** What the press in progress does: 'paint' | 'flag' | 'magnifier' (null when not pressed). */
  #mode = null;
  /** Cell the game inspects with the magnifier, -1 when none (synced from the snapshot). */
  #inspectedCell = -1;
  #listeners = {
    pointerdown: (e) => this.#onDown(e),
    pointermove: (e) => this.#onMove(e),
    pointerup: (e) => this.#onUp(e, true),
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

  /** Cell the flag would be dropped on while it is being dragged, or -1. */
  get flagDragCell() {
    return this.#mode === 'flag' ? this.#hoverCell : -1;
  }

  /** Sync with the game every frame: painting cursor, and drop a stroke if creative mode was turned off. */
  update(snapshot) {
    const creative = snapshot.settings.creative;
    const tool = snapshot.settings.tool;
    this.#canvas.classList.toggle('is-creative', creative);
    this.#canvas.classList.toggle('is-tool-flag', creative && tool === 'flag');
    this.#canvas.classList.toggle('is-tool-magnifier', creative && tool === 'magnifier');
    this.#canvas.classList.toggle('is-dragging-flag', this.#mode === 'flag');
    if (!creative && this.painting) this.#finish();
    this.#inspectedCell = snapshot.inspected?.cell ?? -1;
    if (this.#inspectedCell >= 0 && (!creative || tool !== 'magnifier')) this.#inspect(-1);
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
    const tool = this.#game.getSetting('tool');
    if (Tool.paints(tool)) {
      if (!this.#game.beginStroke(tool, cell)) return;
      this.#mode = 'paint';
    } else {
      this.#mode = tool;
      if (tool === 'magnifier') this.#inspect(cell);
    }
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
      if (this.#active() && this.#game.getSetting('tool') === 'magnifier') this.#inspect(this.#hoverCell);
      return;
    }
    if (cell < 0) return;
    this.#hoverCell = cell;
    if (cell === this.#lastCell) return;
    if (this.#mode === 'paint') {
      const cols = this.#renderer.geometry.cols;
      this.#game.paintStroke(CellLine.between(cols, this.#lastCell, cell).slice(1));
    } else if (this.#mode === 'magnifier') {
      this.#inspect(cell);
    }
    this.#lastCell = cell;
  }

  /** @param {boolean} [released] a real release (pointerup), not a cancelled gesture */
  #onUp(event, released = false) {
    if (event.pointerId !== this.#pointerId) return;
    const dropOn = this.#mode === 'flag' && released ? this.#renderer.cellAtClient(event.clientX, event.clientY) : -1;
    this.#finish();
    if (dropOn >= 0) this.#game.moveFlag(dropOn);
    if (event.pointerType === 'touch') this.#hoverCell = -1;
  }

  #onLeave() {
    if (!this.painting) {
      this.#hoverCell = -1;
      if (this.#inspectedCell >= 0) this.#inspect(-1);
    }
  }

  /** Magnifier: ask the game about `cell` (-1 to stop), once per cell. */
  #inspect(cell) {
    if (cell === this.#inspectedCell) return;
    this.#inspectedCell = cell;
    this.#game.inspectCell(cell);
  }

  #finish() {
    const pointerId = this.#pointerId;
    this.#pointerId = null;
    this.#lastCell = -1;
    this.#mode = null;
    this.#game.endStroke();
    if (pointerId !== null && this.#canvas.hasPointerCapture(pointerId)) this.#canvas.releasePointerCapture(pointerId);
  }
}
