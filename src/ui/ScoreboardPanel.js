import { STRATEGY_IDS } from '../core/SearchStrategy.js';
import { NumberFormat } from '../i18n/NumberFormat.js';
import { STRINGS } from '../i18n/strings.js';

/**
 * Mini scoreboard shown in the narrator panel: examined cells and route cost
 * of A*, Dijkstra and greedy on the current map, with the current strategy
 * highlighted and costs above the cheapest one marked.
 */
export class ScoreboardPanel {
  #rows = new Map();
  #lastBoard = null;
  #lastStrategy = null;

  /** @param {HTMLElement} container usually NarratorPanel.body */
  constructor(container) {
    const t = STRINGS.scoreboard;
    const table = ScoreboardPanel.#el('table', 'scoreboard');
    table.append(ScoreboardPanel.#el('caption', 'scoreboard__title', t.title));
    const head = ScoreboardPanel.#el('thead');
    const headRow = ScoreboardPanel.#el('tr');
    for (const [text, className] of [
      [t.strategy, 'scoreboard__name'],
      [t.visited, 'scoreboard__num'],
      [t.cost, 'scoreboard__num'],
    ]) {
      const th = ScoreboardPanel.#el('th', className, text);
      th.scope = 'col';
      headRow.append(th);
    }
    head.append(headRow);
    const body = ScoreboardPanel.#el('tbody');
    for (const id of STRATEGY_IDS) {
      const row = ScoreboardPanel.#el('tr', 'scoreboard__row');
      const name = ScoreboardPanel.#el('th', 'scoreboard__name');
      name.scope = 'row';
      const label = ScoreboardPanel.#el('span', '', STRINGS.strategies[id]);
      const current = ScoreboardPanel.#el('span', 'scoreboard__current', ` ${t.current}`);
      current.hidden = true;
      name.append(label, current);
      const visited = ScoreboardPanel.#el('td', 'scoreboard__num', '0');
      const cost = ScoreboardPanel.#el('td', 'scoreboard__num', STRINGS.narrator.noCost);
      row.append(name, visited, cost);
      body.append(row);
      this.#rows.set(id, { row, current, visited, cost });
    }
    table.append(head, body);
    container.append(table);
  }

  /** Refresh from a Game snapshot; touches the DOM only when the board changed. */
  update({ scoreboard, settings }) {
    if (!scoreboard || (scoreboard === this.#lastBoard && settings.strategy === this.#lastStrategy)) return;
    this.#lastBoard = scoreboard;
    this.#lastStrategy = settings.strategy;
    const costs = Object.values(scoreboard).filter((e) => e.found).map((e) => e.cost);
    const best = costs.length ? Math.min(...costs) : null;
    for (const [id, cells] of this.#rows) {
      const entry = scoreboard[id];
      const isCurrent = id === settings.strategy;
      cells.row.classList.toggle('is-current', isCurrent);
      cells.current.hidden = !isCurrent;
      cells.visited.textContent = String(entry.visited);
      cells.cost.textContent = entry.found ? NumberFormat.decimal(entry.cost) : STRINGS.scoreboard.noRoute;
      cells.cost.classList.toggle('is-worse', entry.found && best !== null && entry.cost > best + 1e-9);
    }
  }

  static #el(tag, className = '', text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }
}
