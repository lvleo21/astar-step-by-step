import { strategyFor } from '../../core/SearchStrategy.js';
import { NumberFormat } from '../../i18n/NumberFormat.js';
import { STRINGS } from '../../i18n/strings.js';

/**
 * Step mode overlay: the cell examined by the last step gets a white border
 * (like the article) and an amber dashed line runs from it to the flag,
 * labelled with its h. Strategies that ignore h (Dijkstra) get no line.
 * Draws nothing outside step mode.
 */
export class SearchStepLayer {
  draw(view, snapshot) {
    const current = snapshot.searchStep;
    if (!current) return;
    const { ctx, palette } = view;
    const size = Math.min(view.geometry.cellW, view.geometry.cellH);
    const { search } = snapshot;

    if (strategyFor(search.strategy).usesHeuristic && current.cell !== search.goal) {
      this.#drawGuess(view, size, view.center(current.cell), view.center(search.goal), current.step.h);
    }

    const line = Math.max(2, size * 0.12);
    const r = view.rect(current.cell);
    ctx.setLineDash([]);
    ctx.strokeStyle = palette.get('stepShadow');
    ctx.lineWidth = line + 2;
    ctx.strokeRect(r.x + line / 2, r.y + line / 2, r.w - line, r.h - line);
    ctx.strokeStyle = palette.get('stepCell');
    ctx.lineWidth = line;
    ctx.strokeRect(r.x + line / 2, r.y + line / 2, r.w - line, r.h - line);
  }

  /** Dashed line for h, from the examined cell to the flag, with its value. */
  #drawGuess(view, size, from, to, h) {
    const { ctx, palette } = view;
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(2, size * 0.1);
    ctx.setLineDash([size * 0.28, size * 0.2]);
    ctx.strokeStyle = palette.get('stepGuess');
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
    ctx.setLineDash([]);

    const text = STRINGS.stepMode.hLabel({ h: NumberFormat.decimal(h) });
    const fontSize = Math.max(11, Math.round(size * 0.42));
    ctx.font = `600 ${fontSize}px Rubik, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const x = (from.x + to.x) / 2;
    const y = (from.y + to.y) / 2;
    const w = ctx.measureText(text).width + fontSize * 0.8;
    const hgt = fontSize * 1.5;
    ctx.fillStyle = palette.get('stepLabelBg');
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y - hgt / 2, w, hgt, hgt / 2);
    ctx.fill();
    ctx.fillStyle = palette.get('stepGuess');
    ctx.fillText(text, x, y + 1);
  }
}
