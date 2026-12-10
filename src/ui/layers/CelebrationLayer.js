/**
 * Short burst of confetti and an expanding ring on the cell where the flag was
 * captured. Driven by the Game's flagCaptured event; each burst fades out in
 * under a second. With reduced motion only the ring is drawn.
 */
export class CelebrationLayer {
  static DURATION_MS = 850;
  static PARTICLES = 28;
  static COLORS = Object.freeze(['flag', 'route', 'explorer', 'celebration']);

  /** @type {{cell: number, start: number|null, particles: object[]}[]} */
  #bursts = [];
  #reducedMotion;

  /** @param {import('../../core/EventEmitter.js').EventEmitter} game */
  constructor(game) {
    this.#reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    game.on('flagCaptured', ({ cell }) => {
      this.#bursts.push({ cell, start: null, particles: this.#reducedMotion.matches ? [] : CelebrationLayer.#particles() });
    });
  }

  draw(view) {
    if (this.#bursts.length === 0) return;
    const { ctx, palette } = view;
    const s = Math.min(view.geometry.cellW, view.geometry.cellH);
    this.#bursts = this.#bursts.filter((burst) => {
      // The burst starts on the first frame drawn after the capture.
      burst.start ??= view.time;
      const t = (view.time - burst.start) / CelebrationLayer.DURATION_MS;
      if (t >= 1) return false;
      const { x, y } = view.center(burst.cell);
      const fade = 1 - t * t;

      ctx.globalAlpha = 1 - t;
      ctx.strokeStyle = palette.get('celebration');
      ctx.lineWidth = Math.max(2, s * 0.12 * (1 - t));
      ctx.beginPath();
      ctx.arc(x, y, s * (0.4 + 2.2 * (1 - (1 - t) ** 3)), 0, Math.PI * 2);
      ctx.stroke();

      ctx.globalAlpha = fade;
      for (const p of burst.particles) {
        const travel = (1 - (1 - t) ** 2) * p.speed * s;
        const px = x + Math.cos(p.angle) * travel;
        const py = y + Math.sin(p.angle) * travel + t * t * s * 1.6;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(p.spin * t + p.angle);
        ctx.fillStyle = palette.get(p.color);
        ctx.fillRect(-s * 0.09, -s * 0.05, s * 0.18 * p.size, s * 0.1 * p.size);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      return true;
    });
  }

  static #particles() {
    const { PARTICLES, COLORS } = CelebrationLayer;
    return Array.from({ length: PARTICLES }, (_, i) => ({
      angle: (i / PARTICLES) * Math.PI * 2 + Math.random() * 0.4,
      speed: 1.4 + Math.random() * 1.8,
      spin: (Math.random() - 0.5) * 16,
      size: 0.7 + Math.random() * 0.6,
      color: COLORS[i % COLORS.length],
    }));
  }
}
