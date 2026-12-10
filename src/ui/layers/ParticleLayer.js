import { Direction } from '../../core/PlayerMotion.js';
import { Terrain } from '../../core/Terrain.js';

/**
 * Short-lived particles fed by Game events: a splash when the explorer lands
 * in mud or water and a puff of dust where it bumps into a wall.
 * Positions are kept in cell units so they survive a canvas resize.
 */
export class ParticleLayer {
  /** Splash look per terrain (colours are palette keys). */
  static SPLASH = Object.freeze({
    [Terrain.MUD]: Object.freeze({ colors: ['splashMud', 'mudSpot'], count: 12, speed: 2.4, lift: 2.8, gravity: 11, life: 520, size: 0.18, ring: 'mudSpot' }),
    [Terrain.WATER]: Object.freeze({ colors: ['splashWater', 'waterRipple'], count: 14, speed: 2.8, lift: 3.8, gravity: 12, life: 560, size: 0.14, ring: 'splashWater' }),
  });

  static DUST = Object.freeze({ colors: ['dust'], count: 7, speed: 1.6, lift: 0.9, gravity: 2, life: 320, size: 0.1, ring: null });

  static RING_MS = 420;

  #pending = [];
  #particles = [];
  #rings = [];
  #last = null;

  /** @param {import('../../core/EventEmitter.js').EventEmitter} game */
  constructor(game) {
    game.on('moved', ({ to }) => this.#pending.push({ kind: 'land', cell: to }));
    game.on('bumped', ({ cell, direction }) => this.#pending.push({ kind: 'bump', cell, direction }));
    game.on('mapLoaded', () => {
      this.#pending = [];
      this.#particles = [];
      this.#rings = [];
    });
  }

  draw(view, snapshot) {
    const dt = this.#last === null ? 0 : Math.min(100, Math.max(0, view.time - this.#last));
    this.#last = view.time;
    this.#spawnPending(view, snapshot);
    if (!this.#particles.length && !this.#rings.length) return;

    const { ctx, geometry } = view;
    const unit = Math.min(geometry.cellW, geometry.cellH);
    const seconds = dt / 1000;

    // Ripple rings spreading from the explorer's feet.
    this.#rings = this.#rings.filter((ring) => (ring.age += dt) < ParticleLayer.RING_MS);
    for (const ring of this.#rings) {
      const t = ring.age / ParticleLayer.RING_MS;
      ctx.globalAlpha = 1 - t;
      ctx.strokeStyle = view.palette.get(ring.color);
      ctx.lineWidth = Math.max(1.5, unit * 0.06);
      ctx.beginPath();
      ctx.ellipse(ring.x * geometry.cellW, ring.y * geometry.cellH, unit * (0.25 + 0.4 * t), unit * (0.1 + 0.15 * t), 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    this.#particles = this.#particles.filter((p) => (p.age += dt) < p.life);
    for (const p of this.#particles) {
      p.vy += p.gravity * seconds;
      p.x += p.vx * seconds;
      p.y += p.vy * seconds;
      const fade = 1 - p.age / p.life;
      const size = p.size * unit * (0.6 + 0.4 * fade);
      ctx.globalAlpha = Math.max(0, fade);
      ctx.fillStyle = view.palette.get(p.color);
      ctx.fillRect(p.x * geometry.cellW - size / 2, p.y * geometry.cellH - size / 2, size, size);
    }
    ctx.globalAlpha = 1;
  }

  #spawnPending(view, snapshot) {
    const { grid } = snapshot;
    for (const event of this.#pending) {
      const cx = grid.x(event.cell) + 0.5;
      const cy = grid.y(event.cell) + 0.5;
      if (event.kind === 'land') {
        const look = ParticleLayer.SPLASH[grid.get(event.cell)];
        // Splash from the explorer's feet.
        if (look) this.#burst(look, cx, cy + 0.25, 0, -1);
      } else {
        const [dx, dy] = Direction[event.direction] ?? [0, 0];
        this.#burst(ParticleLayer.DUST, cx + dx * 0.45, cy + dy * 0.45, -dx, -dy);
      }
    }
    this.#pending = [];
  }

  /** Throw `look.count` particles from (x, y), biased towards (bx, by). */
  #burst(look, x, y, bx, by) {
    if (look.ring) this.#rings.push({ x, y, age: 0, color: look.ring });
    for (let i = 0; i < look.count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = look.speed * (0.4 + Math.random() * 0.6);
      this.#particles.push({
        // Start on a small ring so the drops are not hidden under the explorer.
        x: x + Math.cos(angle) * 0.22,
        y: y + Math.sin(angle) * 0.08,
        vx: Math.cos(angle) * speed + bx * look.lift * 0.5,
        vy: Math.sin(angle) * speed * 0.5 + (by < 0 ? -look.lift * (0.5 + Math.random() * 0.5) : by * look.lift * 0.5),
        gravity: look.gravity,
        age: 0,
        life: look.life * (0.7 + Math.random() * 0.3),
        size: look.size * (0.7 + Math.random() * 0.6),
        color: look.colors[i % look.colors.length],
      });
    }
  }
}
