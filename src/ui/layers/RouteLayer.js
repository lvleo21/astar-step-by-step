/**
 * The current best route: a thick coral line with a soft shadow, drawn from
 * the explorer's on-screen position to the flag.
 */
export class RouteLayer {
  /** @param {{explorerPosition: (view: any, snapshot: any) => {x: number, y: number}}} options */
  constructor({ explorerPosition }) {
    this.explorerPosition = explorerPosition;
  }

  draw(view, snapshot) {
    const { path, found } = snapshot.route;
    if (!found || path.length < 2) return;
    const { ctx } = view;
    const size = Math.min(view.geometry.cellW, view.geometry.cellH);
    // Start at the explorer's interpolated position so the line never lags behind.
    const start = this.explorerPosition(view, snapshot);
    const points = [start, ...path.slice(1).map((cell) => view.center(cell))];

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const [width, color, offset] of [
      [size * 0.42, view.palette.get('routeShadow'), size * 0.05],
      [size * 0.28, view.palette.get('route'), 0],
    ]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y + offset) : ctx.moveTo(p.x, p.y + offset)));
      ctx.stroke();
    }
  }
}
