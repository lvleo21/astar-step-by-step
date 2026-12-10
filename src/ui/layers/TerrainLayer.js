import { Terrain, TerrainCatalog } from '../../core/Terrain.js';
import { TerrainPainters } from './TerrainPainters.js';

/**
 * Tiles: grass with a two-tone checker for texture, stone walls with a
 * highlight and a shadow, then the faint grid lines.
 * New terrains get a painter in #painters keyed by terrain id; the default
 * painter fills the cell with the palette colour named by the terrain key.
 */
export class TerrainLayer {
  #tone = null;
  #toneSize = 0;

  /** @type {Record<number, (view: any, rect: any, cell: number, grid: any) => void>} */
  #painters = {
    [Terrain.GRASS]: (view, r, cell) => {
      view.ctx.fillStyle = view.palette.get(this.#toneOf(cell) ? 'grass2' : 'grass');
      view.ctx.fillRect(r.x, r.y, r.w + 0.5, r.h + 0.5);
    },
    [Terrain.WALL]: (view, r) => {
      const { ctx } = view;
      ctx.fillStyle = view.palette.get('wall');
      ctx.fillRect(r.x, r.y, r.w + 0.5, r.h + 0.5);
      ctx.fillStyle = 'rgba(255,255,255,.2)';
      ctx.fillRect(r.x, r.y, r.w, r.h * 0.18);
      ctx.fillStyle = 'rgba(0,0,0,.28)';
      ctx.fillRect(r.x, r.y + r.h * 0.8, r.w, r.h * 0.2);
    },
    ...TerrainPainters.all(),
  };

  draw(view, snapshot) {
    const { grid } = snapshot;
    this.#ensureTone(grid.size);
    for (let cell = 0; cell < grid.size; cell++) {
      const terrain = grid.get(cell);
      const painter = this.#painters[terrain] ?? this.#defaultPainter(terrain);
      painter(view, view.rect(cell), cell, grid);
    }
    this.#drawGridLines(view);
  }

  #defaultPainter(terrain) {
    const key = TerrainCatalog.info(terrain).key;
    return (view, r) => {
      view.ctx.fillStyle = view.palette.get(key);
      view.ctx.fillRect(r.x, r.y, r.w + 0.5, r.h + 0.5);
    };
  }

  #drawGridLines(view) {
    const { ctx, geometry, width, height } = view;
    ctx.strokeStyle = view.palette.get('gridline');
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= geometry.cols; x++) {
      const px = Math.round(x * geometry.cellW) + 0.5;
      ctx.moveTo(px, 0);
      ctx.lineTo(px, height);
    }
    for (let y = 0; y <= geometry.rows; y++) {
      const py = Math.round(y * geometry.cellH) + 0.5;
      ctx.moveTo(0, py);
      ctx.lineTo(width, py);
    }
    ctx.stroke();
  }

  /** Stable pseudo-random grass tone per cell (purely decorative). */
  #toneOf(cell) {
    return this.#tone[cell];
  }

  #ensureTone(size) {
    if (this.#toneSize === size) return;
    this.#toneSize = size;
    this.#tone = new Uint8Array(size);
    let seed = 11;
    for (let i = 0; i < size; i++) {
      seed = (seed * 16807) % 2147483647;
      this.#tone[i] = seed / 2147483647 < 0.35 ? 1 : 0;
    }
  }
}
