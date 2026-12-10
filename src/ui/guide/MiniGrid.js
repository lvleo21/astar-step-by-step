import { Terrain, TerrainCatalog } from '../../core/Terrain.js';
import { NumberFormat } from '../../i18n/NumberFormat.js';
import { STRINGS } from '../../i18n/strings.js';
import { GUIDE_FIGURES } from './GuideFigures.js';

/**
 * Draws a figure of GuideFigures as static HTML/CSS: one CSS grid per panel,
 * cells coloured by the palette custom properties (the same ones the canvas
 * reads), the examined / queued marks of the search wave, the route as an
 * inline SVG line, the numbers, a caption and a legend of what appears.
 * Nothing moves and nothing is computed here: the data is checked by tests.
 */
export class MiniGrid {
  static #TERRAIN_BY_CHAR = Object.freeze({
    '.': Terrain.GRASS,
    '#': Terrain.WALL,
    '~': Terrain.MUD,
    ':': Terrain.SAND,
    w: Terrain.WATER,
    '=': Terrain.ROAD,
    S: Terrain.GRASS,
    G: Terrain.GRASS,
  });

  static #MARKS = Object.freeze({ v: 'examined', o: 'queue', n: 'next' });

  /** Legend entries, in the order they are listed. */
  static #LEGEND = Object.freeze(['explorer', 'flag', 'route', 'examined', 'queue', 'next', 'blocked']);

  /**
   * @param {string} id key of GUIDE_FIGURES (and of STRINGS.guide.figures)
   * @returns {HTMLElement} a <figure>
   */
  static figure(id) {
    const data = GUIDE_FIGURES[id];
    const text = STRINGS.guide.figures[id];
    if (!data || !text) throw new RangeError(`Unknown guide figure: ${id}`);
    const caption = text.caption(MiniGrid.#formattedFacts(data.facts));

    const figure = MiniGrid.#el('figure', 'guide-figure');
    const panels = MiniGrid.#el('div', 'guide-figure__panels');
    const used = new Set();
    data.panels.forEach((panel, i) => {
      const name = text.panels?.[i];
      panels.append(MiniGrid.#panel(panel, name ?? caption, name, used));
    });
    const legend = MiniGrid.#el('ul', 'guide-legend');
    legend.setAttribute('aria-hidden', 'true');
    for (const key of MiniGrid.#LEGEND) {
      if (!used.has(key)) continue;
      const item = MiniGrid.#el('li', `guide-legend__item guide-legend__item--${key}`);
      item.append(MiniGrid.#el('span', 'guide-legend__swatch'), STRINGS.guide.legend[key]);
      legend.append(item);
    }
    figure.append(panels, legend, MiniGrid.#el('figcaption', 'guide-figure__caption', caption));
    return figure;
  }

  /**
   * Terrain costs as swatches (cost to enter each terrain), cheapest first.
   * @returns {HTMLElement}
   */
  static terrains() {
    const t = STRINGS.guide;
    const list = MiniGrid.#el('ul', 'guide-terrains');
    list.setAttribute('aria-label', t.terrainsLabel);
    const byCost = TerrainCatalog.ids().sort((a, b) => TerrainCatalog.cost(a) - TerrainCatalog.cost(b));
    for (const id of byCost) {
      const { key, cost } = TerrainCatalog.info(id);
      const item = MiniGrid.#el('li', 'guide-terrains__item');
      const swatch = MiniGrid.#el('span', `guide-terrains__swatch minigrid__cell--${key}`);
      const value = Number.isFinite(cost) ? NumberFormat.decimal(cost) : t.wallCost;
      item.append(
        swatch,
        MiniGrid.#el('span', 'guide-terrains__name', STRINGS.terrain[key]),
        MiniGrid.#el('span', 'guide-terrains__cost', value),
      );
      list.append(item);
    }
    return list;
  }

  static #formattedFacts(facts = {}) {
    return Object.fromEntries(Object.entries(facts).map(([name, { value }]) => [name, NumberFormat.decimal(value)]));
  }

  /** One grid (plus its name when the figure has several). */
  static #panel(panel, label, name, used) {
    const rows = panel.map.length;
    const cols = panel.map[0].length;
    const wrap = MiniGrid.#el('div', `guide-figure__panel${panel.size === 'large' ? ' guide-figure__panel--large' : ''}`);
    wrap.style.setProperty('--cols', String(cols));
    wrap.style.setProperty('--rows', String(rows));
    const grid = MiniGrid.#el('div', 'minigrid');
    grid.setAttribute('role', 'img');
    grid.setAttribute('aria-label', label);

    const labels = new Map((panel.labels ?? []).map((entry) => [`${entry.at[0]},${entry.at[1]}`, entry]));
    const blocked = new Set((panel.blocked ?? []).map(([x, y]) => `${x},${y}`));
    panel.map.forEach((line, y) => {
      [...line].forEach((ch, x) => {
        const cell = MiniGrid.#el('div', `minigrid__cell minigrid__cell--${TerrainCatalog.info(MiniGrid.#TERRAIN_BY_CHAR[ch]).key}`);
        const mark = MiniGrid.#MARKS[panel.marks?.[y][x]];
        if (mark) {
          cell.classList.add(`minigrid__cell--${mark}`);
          used.add(mark);
        }
        if (blocked.has(`${x},${y}`)) {
          cell.append(MiniGrid.#el('span', 'minigrid__blocked', '✕'));
          used.add('blocked');
        }
        if (ch === 'S') {
          cell.append(MiniGrid.#el('span', 'minigrid__explorer'));
          used.add('explorer');
        } else if (ch === 'G' && !panel.hideGoal) {
          cell.append(MiniGrid.#el('span', 'minigrid__flag'));
          used.add('flag');
        }
        const value = panel.values?.rows[y][x];
        if (value !== undefined && value !== null) cell.append(MiniGrid.#number('minigrid__value', value));
        const label = labels.get(`${x},${y}`);
        if (label) MiniGrid.#appendLabel(cell, label);
        grid.append(cell);
      });
    });
    if (panel.route?.length) {
      grid.append(MiniGrid.#route(panel.route, cols, rows));
      used.add('route');
    }
    wrap.append(grid);
    if (name) wrap.append(MiniGrid.#el('p', 'guide-figure__name', name));
    return wrap;
  }

  /** g, h and f in three corners, or a single number in the middle. */
  static #appendLabel(cell, { g, h, f }) {
    const parts = [
      ['g', g],
      ['h', h],
      ['f', f],
    ].filter(([, value]) => value !== undefined);
    if (parts.length === 1) {
      cell.append(MiniGrid.#number('minigrid__value', parts[0][1]));
      return;
    }
    for (const [key, value] of parts) {
      const span = MiniGrid.#number(`minigrid__${key}`, value);
      span.textContent = `${key} ${span.textContent}`;
      cell.append(span);
    }
  }

  static #number(className, value) {
    return MiniGrid.#el('span', className, NumberFormat.decimal(value));
  }

  /** The route as a polyline through the cell centres (viewBox: one unit per cell). */
  static #route(route, cols, rows) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'minigrid__route');
    svg.setAttribute('viewBox', `0 0 ${cols} ${rows}`);
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('aria-hidden', 'true');
    const points = route.map(([x, y]) => `${x + 0.5},${y + 0.5}`).join(' ');
    for (const className of ['minigrid__route-shadow', 'minigrid__route-line']) {
      const line = document.createElementNS(ns, 'polyline');
      line.setAttribute('class', className);
      line.setAttribute('points', points);
      svg.append(line);
    }
    return svg;
  }

  static #el(tag, className, text) {
    const el = document.createElement(tag);
    el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }
}
