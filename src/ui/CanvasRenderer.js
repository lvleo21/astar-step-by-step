import { GridLayout } from './GridLayout.js';

/**
 * @typedef {object} View drawing context handed to every layer
 * @property {CanvasRenderingContext2D} ctx
 * @property {import('./Palette.js').Palette} palette
 * @property {{cellW: number, cellH: number, cols: number, rows: number}} geometry
 * @property {number} width CSS pixels
 * @property {number} height CSS pixels
 * @property {number} time milliseconds from the render clock (for animation)
 * @property {(cell: number) => {x: number, y: number, w: number, h: number}} rect
 * @property {(cell: number) => {x: number, y: number}} center
 */

/**
 * Layer interface: anything with draw(view, snapshot). Layers are drawn in
 * the order they were added, so later layers paint on top.
 * @typedef {{draw: (view: View, snapshot: object) => void}} Layer
 */

/**
 * Draws game snapshots onto a full-screen canvas, honouring devicePixelRatio.
 * It knows nothing about the game rules: each visual concern is a Layer.
 */
export class CanvasRenderer {
  #canvas;
  #ctx;
  #palette;
  #layers = [];
  #geometry = null;

  /**
   * @param {HTMLCanvasElement} canvas
   * @param {import('./Palette.js').Palette} palette
   */
  constructor(canvas, palette) {
    this.#canvas = canvas;
    this.#ctx = canvas.getContext('2d');
    this.#palette = palette;
  }

  /** @param {Layer} layer */
  addLayer(layer) {
    this.#layers.push(layer);
    return this;
  }

  /** Geometry of the last frame, for converting pointer positions to cells. */
  get geometry() {
    return this.#geometry;
  }

  /** Cell under a client-space point, or -1. */
  cellAtClient(clientX, clientY) {
    if (!this.#geometry) return -1;
    const box = this.#canvas.getBoundingClientRect();
    return GridLayout.cellAt(clientX - box.left, clientY - box.top, this.#geometry);
  }

  /**
   * @param {object} snapshot Game#snapshot()
   * @param {number} [time] render clock in ms
   */
  render(snapshot, time = 0) {
    const width = this.#canvas.clientWidth;
    const height = this.#canvas.clientHeight;
    if (!width || !height) return;
    this.#resizeBackingStore(width, height);

    const ctx = this.#ctx;
    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const geometry = GridLayout.geometry(width, height, snapshot.cols, snapshot.rows);
    this.#geometry = geometry;
    const { cellW, cellH, cols } = geometry;
    /** @type {View} */
    const view = {
      ctx,
      palette: this.#palette,
      geometry,
      width,
      height,
      time,
      rect: (cell) => ({ x: (cell % cols) * cellW, y: Math.floor(cell / cols) * cellH, w: cellW, h: cellH }),
      center: (cell) => ({ x: ((cell % cols) + 0.5) * cellW, y: (Math.floor(cell / cols) + 0.5) * cellH }),
    };
    for (const layer of this.#layers) {
      ctx.save();
      layer.draw(view, snapshot);
      ctx.restore();
    }
  }

  #resizeBackingStore(width, height) {
    const dpr = window.devicePixelRatio || 1;
    const w = Math.round(width * dpr);
    const h = Math.round(height * dpr);
    if (this.#canvas.width !== w || this.#canvas.height !== h) {
      this.#canvas.width = w;
      this.#canvas.height = h;
    }
  }
}
