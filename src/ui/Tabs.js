/**
 * Tab strip and panels following the ARIA tabs pattern: role="tablist" with
 * one role="tab" button per panel, ←/→ (and Home/End) move between tabs and
 * select them, only the selected tab is in the Tab order. The strip scrolls
 * sideways when the tabs do not fit (CSS). The active tab is UI-only state.
 */
export class Tabs {
  #list;
  #panels;
  #idPrefix;
  /** @type {{id: string, tab: HTMLButtonElement, panel: HTMLElement}[]} */
  #items = [];
  #active = null;

  /**
   * @param {object} options
   * @param {string} options.id prefix for the tab and panel ids
   * @param {string} options.label accessible name of the tab list (PT-BR)
   */
  constructor({ id, label }) {
    this.#idPrefix = id;
    this.#list = document.createElement('div');
    this.#list.className = 'tabs';
    this.#list.setAttribute('role', 'tablist');
    this.#list.setAttribute('aria-label', label);
    this.#list.addEventListener('keydown', (event) => this.#onKeyDown(event));
    this.#panels = document.createElement('div');
    this.#panels.className = 'tab-panels';
  }

  /** The tab strip, to place where the owner wants it. */
  get list() {
    return this.#list;
  }

  /** Container of every panel (only the active one is shown). */
  get panels() {
    return this.#panels;
  }

  get active() {
    return this.#active;
  }

  /** The selected tab button (e.g. to focus it when a dialog opens). */
  get activeTab() {
    return this.#items.find((item) => item.id === this.#active)?.tab ?? null;
  }

  /**
   * Add a tab and its panel; the first one added is selected.
   * @param {string} id stable identifier, e.g. 'search'
   * @param {string} label PT-BR tab label from strings.js
   * @returns {HTMLElement} the panel to fill
   */
  add(id, label) {
    const existing = this.#items.find((item) => item.id === id);
    if (existing) return existing.panel;
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.className = 'tabs__tab';
    tab.id = `${this.#idPrefix}-tab-${id}`;
    tab.textContent = label;
    tab.setAttribute('role', 'tab');
    tab.addEventListener('click', () => this.select(id));
    const panel = document.createElement('div');
    panel.className = 'tab-panels__panel';
    panel.id = `${this.#idPrefix}-panel-${id}`;
    panel.dataset.tab = id;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    tab.setAttribute('aria-controls', panel.id);
    this.#list.append(tab);
    this.#panels.append(panel);
    this.#items.push({ id, tab, panel });
    if (this.#active === null) this.select(id);
    else this.#render();
    return panel;
  }

  /** Select a tab by id; unknown ids are ignored. */
  select(id) {
    if (!this.#items.some((item) => item.id === id)) return;
    this.#active = id;
    this.#render();
  }

  #render() {
    for (const { id, tab, panel } of this.#items) {
      const selected = id === this.#active;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      panel.hidden = !selected;
      if (selected) tab.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    }
  }

  #onKeyDown(event) {
    const index = this.#items.findIndex((item) => item.tab === event.target);
    if (index < 0) return;
    const last = this.#items.length - 1;
    const moves = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: last };
    if (!(event.key in moves)) return;
    event.preventDefault();
    // Keep the arrow keys from reaching the game (walking or stepping the search).
    event.stopPropagation();
    const next = (moves[event.key] + this.#items.length) % this.#items.length;
    const { id, tab } = this.#items[next];
    this.select(id);
    tab.focus();
  }
}
