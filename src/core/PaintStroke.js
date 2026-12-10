import { Brush } from './Brush.js';
import { PaintTool } from './PaintTool.js';
import { Terrain } from './Terrain.js';

/**
 * One brush stroke, from press to release. The first cell decides the
 * terrain for the whole stroke: a tool painted on a cell that already has
 * its terrain lays grass instead, and keeps laying grass until release.
 * The stroke remembers each cell's terrain before it was first changed, so
 * the stroke can later be undone as a single unit.
 */
export class PaintStroke {
  #grid;
  #size;
  /** @type {Map<number, number>} cell → terrain before this stroke */
  #before = new Map();

  /**
   * @param {import('./Grid.js').Grid} grid
   * @param {string} tool a PaintTool id
   * @param {number} cell first cell of the stroke
   * @param {number} size brush width in cells
   */
  constructor(grid, tool, cell, size) {
    const terrain = PaintTool.terrain(tool);
    this.#grid = grid;
    this.#size = size;
    this.tool = tool;
    this.terrain = PaintTool.toggles(tool) && grid.get(cell) === terrain ? Terrain.GRASS : terrain;
  }

  /**
   * Paint the brush footprint around each of `cells`.
   * @param {number[]} cells brush centres
   * @param {(cell: number) => boolean} isProtected cells that must never change
   * @returns {number[]} cells whose terrain changed
   */
  paint(cells, isProtected) {
    const changed = [];
    for (const centre of cells) {
      for (const cell of Brush.footprint(this.#grid, centre, this.#size)) {
        const current = this.#grid.get(cell);
        if (current === this.terrain || isProtected(cell)) continue;
        if (!this.#before.has(cell)) this.#before.set(cell, current);
        this.#grid.set(cell, this.terrain);
        changed.push(cell);
      }
    }
    return changed;
  }

  /** Terrain each touched cell had before the stroke (copy). */
  get before() {
    return new Map(this.#before);
  }
}
