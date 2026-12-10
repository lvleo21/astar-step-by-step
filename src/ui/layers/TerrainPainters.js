import { Terrain } from '../../core/Terrain.js';

/**
 * Tile painters for the costly terrains: mud with dark spots, sand with
 * grains, water with drifting ripples and road with a dashed stripe.
 * Decoration is placed by a stable per-cell hash so tiles do not flicker.
 * Each painter has the signature (view, rect, cell, grid).
 */
export class TerrainPainters {
  /** @returns {Record<number, (view: any, r: any, cell: number, grid: any) => void>} */
  static all() {
    return {
      [Terrain.MUD]: TerrainPainters.mud,
      [Terrain.SAND]: TerrainPainters.sand,
      [Terrain.WATER]: TerrainPainters.water,
      [Terrain.ROAD]: TerrainPainters.road,
    };
  }

  /** Stable pseudo-random value in [0, 1) for (cell, salt). */
  static hash(cell, salt) {
    let h = Math.imul(cell + 1, 0x9e3779b1) ^ Math.imul(salt + 1, 0x85ebca77);
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
    h ^= h >>> 13;
    return (h >>> 0) / 4294967296;
  }

  static #fill(view, r, key) {
    view.ctx.fillStyle = view.palette.get(key);
    view.ctx.fillRect(r.x, r.y, r.w + 0.5, r.h + 0.5);
  }

  static mud(view, r, cell) {
    const { ctx } = view;
    const hash = TerrainPainters.hash;
    TerrainPainters.#fill(view, r, 'mud');
    ctx.fillStyle = view.palette.get('mudSpot');
    const spots = 3 + Math.floor(hash(cell, 0) * 2);
    for (let i = 0; i < spots; i++) {
      const x = r.x + r.w * (0.15 + 0.7 * hash(cell, 1 + i * 3));
      const y = r.y + r.h * (0.15 + 0.7 * hash(cell, 2 + i * 3));
      const size = Math.min(r.w, r.h) * (0.08 + 0.1 * hash(cell, 3 + i * 3));
      ctx.beginPath();
      ctx.ellipse(x, y, size * 1.4, size, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // A small wet glint.
    ctx.fillStyle = 'rgba(255,255,255,.18)';
    ctx.beginPath();
    ctx.ellipse(r.x + r.w * (0.25 + 0.5 * hash(cell, 20)), r.y + r.h * (0.25 + 0.5 * hash(cell, 21)), r.w * 0.07, r.h * 0.04, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  static sand(view, r, cell) {
    const { ctx } = view;
    const hash = TerrainPainters.hash;
    TerrainPainters.#fill(view, r, 'sand');
    const grain = Math.max(1.5, Math.min(r.w, r.h) * 0.06);
    ctx.fillStyle = view.palette.get('sandGrain');
    for (let i = 0; i < 9; i++) {
      ctx.fillRect(r.x + (r.w - grain) * hash(cell, 1 + i * 2), r.y + (r.h - grain) * hash(cell, 2 + i * 2), grain, grain);
    }
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    for (let i = 0; i < 3; i++) {
      ctx.fillRect(r.x + (r.w - grain) * hash(cell, 40 + i * 2), r.y + (r.h - grain) * hash(cell, 41 + i * 2), grain, grain);
    }
  }

  static water(view, r, cell) {
    const { ctx } = view;
    const hash = TerrainPainters.hash;
    TerrainPainters.#fill(view, r, 'water');
    ctx.strokeStyle = view.palette.get('waterRipple');
    ctx.lineWidth = Math.max(1, Math.min(r.w, r.h) * 0.05);
    ctx.lineCap = 'round';
    for (let i = 0; i < 2; i++) {
      const phase = hash(cell, 1 + i) * Math.PI * 2;
      const drift = Math.sin(view.time / 900 + phase) * r.w * 0.06;
      const y = r.y + r.h * (0.3 + 0.4 * i) + (hash(cell, 5 + i) - 0.5) * r.h * 0.12;
      const x0 = r.x + r.w * (0.15 + 0.2 * hash(cell, 8 + i)) + drift;
      const len = r.w * 0.45;
      const amp = r.h * 0.06;
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.quadraticCurveTo(x0 + len * 0.25, y - amp, x0 + len * 0.5, y);
      ctx.quadraticCurveTo(x0 + len * 0.75, y + amp, x0 + len, y);
      ctx.stroke();
    }
  }

  static road(view, r, cell, grid) {
    const { ctx } = view;
    TerrainPainters.#fill(view, r, 'road');
    const x = grid.x(cell);
    const y = grid.y(cell);
    const isRoad = (cx, cy) => grid.inBounds(cx, cy) && grid.get(grid.index(cx, cy)) === Terrain.ROAD;
    const left = isRoad(x - 1, y);
    const right = isRoad(x + 1, y);
    const up = isRoad(x, y - 1);
    const down = isRoad(x, y + 1);
    const horizontal = left || right;
    const vertical = up || down;

    // Kerbs on the sides that do not continue into more road.
    const kerb = Math.max(1, Math.min(r.w, r.h) * 0.08);
    ctx.fillStyle = view.palette.get('roadEdge');
    if (!up) ctx.fillRect(r.x, r.y, r.w + 0.5, kerb);
    if (!down) ctx.fillRect(r.x, r.y + r.h - kerb, r.w + 0.5, kerb);
    if (!left) ctx.fillRect(r.x, r.y, kerb, r.h + 0.5);
    if (!right) ctx.fillRect(r.x + r.w - kerb, r.y, kerb, r.h + 0.5);

    // Dashed centre stripe along the road; none at crossings.
    if (horizontal && vertical) return;
    const stripe = Math.max(1, Math.min(r.w, r.h) * 0.08);
    ctx.fillStyle = view.palette.get('roadStripe');
    for (const start of [0.125, 0.625]) {
      if (vertical) ctx.fillRect(r.x + (r.w - stripe) / 2, r.y + r.h * start, stripe, r.h * 0.25);
      else ctx.fillRect(r.x + r.w * start, r.y + (r.h - stripe) / 2, r.w * 0.25, stripe);
    }
  }
}
