import { NumberFormat } from '../../i18n/NumberFormat.js';
import { STRINGS } from '../../i18n/strings.js';

/**
 * Magnifier: rings the inspected cell and shows its numbers in a small
 * label above it (g + h = f, only h when the search has not reached it).
 * Walls get the ring only. Draws nothing when no cell is inspected.
 */
export class MagnifierLayer {
  draw(view, snapshot) {
    const info = snapshot.inspected;
    if (!info || !snapshot.settings.creative) return;
    const { ctx, palette } = view;
    const size = Math.min(view.geometry.cellW, view.geometry.cellH);
    const r = view.rect(info.cell);
    const line = Math.max(2, size * 0.1);

    ctx.strokeStyle = palette.get('magnifierShadow');
    ctx.lineWidth = line + 2;
    ctx.strokeRect(r.x + line / 2, r.y + line / 2, r.w - line, r.h - line);
    ctx.strokeStyle = palette.get('magnifierRing');
    ctx.lineWidth = line;
    ctx.strokeRect(r.x + line / 2, r.y + line / 2, r.w - line, r.h - line);

    if (!info.walkable) return;
    const t = STRINGS.magnifier;
    const d = NumberFormat.decimal;
    const text = info.reached ? t.label({ g: d(info.g), h: d(info.h), f: d(info.f) }) : t.labelUnreached({ h: d(info.h) });
    this.#drawLabel(view, size, r, text);
  }

  /** Pill with the numbers above the cell (below it on the top row), kept inside the field. */
  #drawLabel(view, size, r, text) {
    const { ctx, palette } = view;
    const fontSize = Math.max(11, Math.round(size * 0.4));
    ctx.font = `600 ${fontSize}px Rubik, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const w = ctx.measureText(text).width + fontSize * 0.9;
    const h = fontSize * 1.5;
    const gap = Math.max(3, size * 0.12);
    const x = Math.min(Math.max(r.x + r.w / 2, w / 2 + 2), view.width - w / 2 - 2);
    const above = r.y - gap - h / 2;
    const y = above - h / 2 >= 0 ? above : r.y + r.h + gap + h / 2;
    ctx.fillStyle = palette.get('magnifierLabelBg');
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 2);
    ctx.fill();
    ctx.fillStyle = palette.get('magnifierRing');
    ctx.fillText(text, x, y + 1);
  }
}
