/**
 * The flag and the blue explorer (drawn last so they sit on top of the route).
 * The explorer is interpolated between cells with an ease so movement looks
 * smooth while the core stays tile-based.
 */
export class ActorsLayer {
  #jolt;

  /** @param {{jolt?: {offset: (view: any) => {x: number, y: number}}}} [options] extra explorer offset (wall bump) */
  constructor({ jolt = null } = {}) {
    this.#jolt = jolt;
  }

  /** Smoothstep easing for the walk between two cells. */
  static ease(t) {
    return t * t * (3 - 2 * t);
  }

  /** On-screen centre of the explorer, interpolated while crossing a cell. */
  static explorerPosition(view, snapshot) {
    const { cell, target, progress, moving } = snapshot.player;
    const from = view.center(cell);
    if (!moving) return from;
    const to = view.center(target);
    const t = ActorsLayer.ease(progress);
    return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
  }

  draw(view, snapshot) {
    this.#drawFlag(view, view.center(snapshot.flag));
    const position = ActorsLayer.explorerPosition(view, snapshot);
    if (this.#jolt) {
      const offset = this.#jolt.offset(view);
      position.x += offset.x;
      position.y += offset.y;
    }
    this.#drawExplorer(view, position, snapshot);
  }

  #drawFlag(view, { x, y }) {
    const { ctx, palette } = view;
    const s = Math.min(view.geometry.cellW, view.geometry.cellH);
    const wave = Math.sin(view.time / 260) * s * 0.03;
    ctx.fillStyle = 'rgba(0,0,0,.25)';
    ctx.beginPath();
    ctx.ellipse(x, y + s * 0.36, s * 0.28, s * 0.08, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = palette.get('pole');
    ctx.fillRect(x - s * 0.2, y - s * 0.38, s * 0.08, s * 0.76);
    ctx.fillStyle = palette.get('flag');
    ctx.beginPath();
    ctx.moveTo(x - s * 0.12, y - s * 0.38);
    ctx.lineTo(x + s * 0.36, y - s * 0.22 + wave);
    ctx.lineTo(x - s * 0.12, y - s * 0.04);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    ctx.beginPath();
    ctx.moveTo(x - s * 0.12, y - s * 0.38);
    ctx.lineTo(x + s * 0.36, y - s * 0.22 + wave);
    ctx.lineTo(x - s * 0.12, y - s * 0.27);
    ctx.fill();
  }

  #drawExplorer(view, { x, y }, snapshot) {
    const { ctx, palette } = view;
    const s = Math.min(view.geometry.cellW, view.geometry.cellH);
    const r = s * 0.36;
    // Small hop while walking.
    const hop = snapshot.player.moving ? Math.sin(snapshot.player.progress * Math.PI) * s * 0.08 : 0;
    const by = y - hop;
    ctx.fillStyle = 'rgba(0,0,0,.25)';
    ctx.beginPath();
    ctx.ellipse(x, y + r * 0.95, r * 0.8, r * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = palette.get('explorer');
    ctx.beginPath();
    ctx.arc(x, by, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.3)';
    ctx.beginPath();
    ctx.arc(x - r * 0.35, by - r * 0.35, r * 0.35, 0, Math.PI * 2);
    ctx.fill();
    // Eyes look towards the flag.
    const flag = view.center(snapshot.flag);
    const angle = Math.atan2(flag.y - by, flag.x - x);
    const lookX = Math.cos(angle) * r * 0.08;
    const lookY = Math.sin(angle) * r * 0.08;
    for (const side of [-1, 1]) {
      const ex = x + side * r * 0.32;
      const ey = by - r * 0.08;
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(ex, ey, r * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#10223a';
      ctx.beginPath();
      ctx.arc(ex + lookX, ey + lookY, r * 0.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
