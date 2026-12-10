import { NumberFormat } from '../i18n/NumberFormat.js';
import { STRINGS } from '../i18n/strings.js';

/**
 * Translucent, collapsible narrator panel in the top-left corner of the
 * field. Shows the narrator's current message (aria-live polite) and the
 * search counters from the snapshot. Extra sections (e.g. the mini
 * scoreboard) can be appended to `body`; they hide with it when collapsed.
 */
export class NarratorPanel {
  #root;
  #toggle;
  #body;
  #message;
  #counters = {};
  #collapsed = false;
  #lastId = -1;
  #lastCounters = '';
  #flags;
  #flagsValue;
  #lastFlags = 0;
  #collapseListeners = [];

  /** @param {HTMLElement} container element the panel is appended to */
  constructor(container) {
    const t = STRINGS.narrator;
    this.#root = NarratorPanel.#el('section', 'narrator');
    this.#root.setAttribute('aria-label', t.title);

    const header = NarratorPanel.#el('header', 'narrator__header');
    const title = NarratorPanel.#el('h2', 'narrator__title', t.title);
    this.#toggle = NarratorPanel.#el('button', 'narrator__toggle');
    this.#toggle.type = 'button';
    this.#toggle.setAttribute('aria-controls', 'narrator-body');
    this.#toggle.addEventListener('click', () => this.setCollapsed(!this.#collapsed));
    header.append(title, this.#toggle);
    this.#toggle.before(this.#buildFlagsBadge());

    this.#body = NarratorPanel.#el('div', 'narrator__body');
    this.#body.id = 'narrator-body';
    this.#message = NarratorPanel.#el('p', 'narrator__message');
    this.#message.setAttribute('aria-live', 'polite');

    const counters = NarratorPanel.#el('dl', 'narrator__counters');
    for (const key of ['open', 'visited', 'cost']) {
      const item = NarratorPanel.#el('div', 'narrator__counter');
      const value = NarratorPanel.#el('dd', 'narrator__value', '0');
      item.append(NarratorPanel.#el('dt', 'narrator__label', t.counters[key]), value);
      counters.append(item);
      this.#counters[key] = value;
    }
    this.#body.append(this.#message, counters);
    this.#root.append(header, this.#body);
    container.append(this.#root);
    // Small screens start with the panel collapsed so it does not cover the field.
    this.setCollapsed(window.matchMedia(NarratorPanel.NARROW_QUERY).matches);
  }

  /** Screens where the panel starts collapsed. */
  static NARROW_QUERY = '(max-width: 600px)';

  /** Touch screens get an intro that mentions the on-screen D-pad instead of the keyboard. */
  static #textFor(narrator) {
    if (narrator.kind === 'intro' && window.matchMedia('(pointer: coarse)').matches) return STRINGS.narrator.introTouch;
    return narrator.text;
  }

  /** Container for extra sections shown below the counters. */
  get body() {
    return this.#body;
  }

  get collapsed() {
    return this.#collapsed;
  }

  setCollapsed(collapsed) {
    this.#collapsed = collapsed;
    const t = STRINGS.narrator;
    this.#root.classList.toggle('is-collapsed', collapsed);
    this.#body.hidden = collapsed;
    this.#toggle.setAttribute('aria-expanded', String(!collapsed));
    this.#toggle.setAttribute('aria-label', collapsed ? t.expand : t.collapse);
    this.#toggle.title = collapsed ? t.expand : t.collapse;
    this.#toggle.textContent = collapsed ? '▸' : '▾';
    for (const listener of this.#collapseListeners) listener(collapsed);
  }

  /** Call `listener(collapsed)` after every setCollapsed() (e.g. to save the preference). */
  onCollapsedChange(listener) {
    this.#collapseListeners.push(listener);
  }

  /** Refresh from a Game snapshot; touches the DOM only when something changed. */
  update(snapshot) {
    const { narrator, counters } = snapshot;
    if (narrator.id !== this.#lastId) {
      this.#lastId = narrator.id;
      this.#message.textContent = NarratorPanel.#textFor(narrator);
    }
    const key = `${counters.open}|${counters.visited}|${counters.cost}`;
    if (key !== this.#lastCounters) {
      this.#lastCounters = key;
      this.#counters.open.textContent = String(counters.open);
      this.#counters.visited.textContent = String(counters.visited);
      this.#counters.cost.textContent = counters.cost === null ? STRINGS.narrator.noCost : NumberFormat.decimal(counters.cost);
    }
    this.#updateFlags(snapshot.flagsCaptured);
  }

  /** Small flag + count next to the collapse button (stays visible when collapsed). */
  #buildFlagsBadge() {
    const label = STRINGS.narrator.flagsCaptured;
    this.#flags = NarratorPanel.#el('span', 'narrator__flags');
    this.#flags.title = label;
    const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    icon.setAttribute('class', 'narrator__flags-icon');
    icon.setAttribute('viewBox', '0 0 12 14');
    icon.setAttribute('aria-hidden', 'true');
    icon.innerHTML = '<rect x="1" y="1" width="1.6" height="12" fill="currentColor" opacity=".7"/><path d="M2.6 1.2 11 4.4 2.6 7.6z" fill="var(--amber)"/>';
    this.#flagsValue = NarratorPanel.#el('span', 'narrator__flags-value', '0');
    this.#flags.append(icon, NarratorPanel.#el('span', 'narrator__sr', `${label}: `), this.#flagsValue);
    return this.#flags;
  }

  #updateFlags(count = 0) {
    if (count === this.#lastFlags) return;
    const grew = count > this.#lastFlags;
    this.#lastFlags = count;
    this.#flagsValue.textContent = String(count);
    if (!grew) return;
    // Restart the little pop animation.
    this.#flags.classList.remove('is-bumped');
    void this.#flags.offsetWidth;
    this.#flags.classList.add('is-bumped');
  }

  static #el(tag, className, text) {
    const el = document.createElement(tag);
    el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }
}
