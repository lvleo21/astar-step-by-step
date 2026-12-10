/**
 * Move flag tool: while the flag is dragged, a translucent flag marks the
 * cell it would be dropped on, ringed amber when the drop is allowed and
 * crossed out in coral when it is not (wall, explorer).
 */
export class FlagDragLayer {
  /**
   * @param {object} options
   * @param {() => number} options.dragCell drop cell while dragging, -1 otherwise
   * @param {(cell: number) => boolean} options.canPlace whether the flag may stand on a cell
   */
  constructor({ dragCell, canPlace }) {
    this.dragCell = dragCell;
    this.canPlace = canPlace;
  }

  draw(view, snapshot) {
    const cell = this.dragCell();
    if (cell < 0 || cell >= snapshot.cols * snapshot.rows || !snapshot.settings.creative) return;
    const { ctx, palette } = view;
    const ok = this.canPlace(cell);
    const s = Math.min(view.geometry.cellW, view.geometry.cellH);
    const r = view.rect(cell);
    const { x, y } = view.center(cell);
    const line = Math.max(2, s * 0.1);
    const color = palette.get(ok ? 'flagDropOk' : 'flagDropBad');

    ctx.globalAlpha = 0.6;
    ctx.fillStyle = palette.get('pole');
    ctx.fillRect(x - s * 0.2, y - s * 0.38, s * 0.08, s * 0.76);
    ctx.fillStyle = palette.get('flag');
    ctx.beginPath();
    ctx.moveTo(x - s * 0.12, y - s * 0.38);
    ctx.lineTo(x + s * 0.36, y - s * 0.22);
    ctx.lineTo(x - s * 0.12, y - s * 0.04);
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.strokeStyle = palette.get('brushShadow');
    ctx.lineWidth = line + 2;
    ctx.strokeRect(r.x + line / 2, r.y + line / 2, r.w - line, r.h - line);
    ctx.strokeStyle = color;
    ctx.lineWidth = line;
    ctx.strokeRect(r.x + line / 2, r.y + line / 2, r.w - line, r.h - line);
    if (ok) return;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(r.x + r.w * 0.25, r.y + r.h * 0.25);
    ctx.lineTo(r.x + r.w * 0.75, r.y + r.h * 0.75);
    ctx.moveTo(r.x + r.w * 0.75, r.y + r.h * 0.25);
    ctx.lineTo(r.x + r.w * 0.25, r.y + r.h * 0.75);
    ctx.stroke();
  }
}
