import { Brush } from '../../core/Brush.js';
import { PaintTool } from '../../core/PaintTool.js';
import { TerrainCatalog } from '../../core/Terrain.js';
import { Tool } from '../../core/Tool.js';

/**
 * Creative mode: outlines the brush footprint under the pointer, tinted with
 * the terrain the selected tool lays.
 */
export class BrushPreviewLayer {
  /** @param {{hoverCell: () => number}} options where the pointer is (-1 when off the field) */
  constructor({ hoverCell }) {
    this.hoverCell = hoverCell;
  }

  draw(view, snapshot) {
    const { settings } = snapshot;
    const cell = this.hoverCell();
    if (!settings.creative || cell < 0 || cell >= snapshot.cols * snapshot.rows) return;
    if (!Tool.paints(settings.tool)) return;
    const cells = Brush.footprint(snapshot, cell, settings.brushSize);
    const first = view.rect(cells[0]);
    const last = view.rect(cells.at(-1));
    const x = first.x;
    const y = first.y;
    const w = last.x + last.w - x;
    const h = last.y + last.h - y;
    const { ctx, palette } = view;
    const terrainKey = TerrainCatalog.info(PaintTool.terrain(settings.tool)).key;

    ctx.globalAlpha = 0.45;
    ctx.fillStyle = palette.get(terrainKey);
    ctx.fillRect(x, y, w, h);
    ctx.globalAlpha = 1;
    const size = Math.min(view.geometry.cellW, view.geometry.cellH);
    for (const [width, color] of [
      [Math.max(3, size * 0.12), palette.get('brushShadow')],
      [Math.max(1.5, size * 0.05), palette.get('brushOutline')],
    ]) {
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
    }
  }
}
