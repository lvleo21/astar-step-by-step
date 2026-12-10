import { CellState } from '../../core/Pathfinder.js';

/**
 * The search wave: replays snapshot.search.trace up to snapshot.wave.step.
 * Examined cells are darkened and cells waiting in the open list get an
 * amber border, like the article. Drawn between the terrain and the route.
 * Cell states are rebuilt incrementally and only reset on a new search.
 */
export class SearchWaveLayer {
  #search = null;
  #state = null;
  #applied = 0;

  draw(view, snapshot) {
    const { search, wave } = snapshot;
    this.#sync(search, wave.step);
    if (this.#applied === 0) return;

    const { ctx, palette } = view;
    const state = this.#state;
    const size = Math.min(view.geometry.cellW, view.geometry.cellH);
    const line = Math.max(1.5, size * 0.08);

    ctx.fillStyle = palette.get('waveVisited');
    for (let cell = 0; cell < state.length; cell++) {
      if (state[cell] !== CellState.CLOSED) continue;
      const r = view.rect(cell);
      ctx.fillRect(r.x, r.y, r.w + 0.5, r.h + 0.5);
    }

    ctx.strokeStyle = palette.get('waveOpen');
    ctx.lineWidth = line;
    ctx.beginPath();
    for (let cell = 0; cell < state.length; cell++) {
      if (state[cell] !== CellState.OPEN) continue;
      const r = view.rect(cell);
      ctx.rect(r.x + line, r.y + line, r.w - line * 2, r.h - line * 2);
    }
    ctx.stroke();
  }

  #sync(search, step) {
    if (search !== this.#search || step < this.#applied || this.#state?.length !== search.gScore.length) {
      this.#search = search;
      this.#state = new Uint8Array(search.gScore.length);
      this.#applied = 0;
      if (search.trace.length) this.#state[search.start] = CellState.OPEN;
    }
    const { trace } = search;
    const end = Math.min(step, trace.length);
    for (; this.#applied < end; this.#applied++) {
      const { cell, added } = trace[this.#applied];
      this.#state[cell] = CellState.CLOSED;
      for (const next of added) this.#state[next] = CellState.OPEN;
    }
  }
}
