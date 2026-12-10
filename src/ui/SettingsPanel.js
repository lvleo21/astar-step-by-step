import { STRINGS } from '../i18n/strings.js';

/**
 * Gear button in the top-right corner and the settings drawer it opens over
 * the field (a plain element, not a native dialog). The panel knows nothing
 * about the game: listeners registered with onToggle() decide what opening
 * and closing mean (PauseController pauses the game). Other features add
 * their controls with addSection(id, title), which returns the container to
 * fill. Esc inside the drawer closes it, even from a form control.
 */
export class SettingsPanel {
  static #GEAR_PATH =
    'M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.5.5 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22' +
    'l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.48.48 0 0 0-.48-.41h-3.84a.47.47 0 0 0-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94' +
    'l-2.39-.96a.48.48 0 0 0-.59.22L2.74 8.87a.47.47 0 0 0 .12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58' +
    'a.5.5 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84' +
    'c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32a.49.49 0 0 0-.12-.61z' +
    'M12 15.6A3.6 3.6 0 1 1 12 8.4a3.6 3.6 0 0 1 0 7.2z';

  #gear;
  #drawer;
  #closeButton;
  #body;
  #sections = new Map();
  #listeners = [];
  #open = false;

  /** @param {HTMLElement} container element the gear and drawer are appended to */
  constructor(container) {
    const t = STRINGS.settings;
    this.#gear = SettingsPanel.#el('button', 'settings-gear');
    this.#gear.type = 'button';
    this.#gear.setAttribute('aria-label', t.open);
    this.#gear.title = t.open;
    this.#gear.setAttribute('aria-controls', 'settings-panel');
    this.#gear.setAttribute('aria-expanded', 'false');
    this.#gear.append(SettingsPanel.#gearIcon());
    this.#gear.addEventListener('click', () => this.toggle());

    this.#drawer = SettingsPanel.#el('aside', 'settings');
    this.#drawer.id = 'settings-panel';
    this.#drawer.setAttribute('role', 'dialog');
    this.#drawer.setAttribute('aria-labelledby', 'settings-title');
    this.#drawer.hidden = true;

    const header = SettingsPanel.#el('header', 'settings__header');
    const title = SettingsPanel.#el('h2', 'settings__title', t.title);
    title.id = 'settings-title';
    this.#closeButton = SettingsPanel.#el('button', 'settings__close', '×');
    this.#closeButton.type = 'button';
    this.#closeButton.setAttribute('aria-label', t.close);
    this.#closeButton.title = t.close;
    this.#closeButton.addEventListener('click', () => this.close());
    header.append(title, this.#closeButton);

    this.#body = SettingsPanel.#el('div', 'settings__body');
    this.#drawer.append(header, this.#body);
    this.#drawer.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      this.close();
    });

    container.append(this.#gear, this.#drawer);
  }

  get isOpen() {
    return this.#open;
  }

  /** @param {(open: boolean) => void} listener called after every open/close */
  onToggle(listener) {
    this.#listeners.push(listener);
    return this;
  }

  open() {
    if (this.#open) return;
    this.#setOpen(true);
    this.#closeButton.focus();
  }

  close() {
    if (!this.#open) return;
    const focusInside = this.#drawer.contains(document.activeElement);
    this.#setOpen(false);
    // Hand focus back to the gear so keyboard users do not lose their place.
    if (focusInside || document.activeElement === document.body) this.#gear.focus();
  }

  toggle() {
    if (this.#open) this.close();
    else this.open();
  }

  /**
   * Add (or get) a titled section of the panel; sections appear in the order
   * they were first added.
   * @param {string} id stable identifier, e.g. 'search'
   * @param {string} title PT-BR heading from strings.js
   * @returns {HTMLElement} container for the section's controls
   */
  addSection(id, title) {
    const existing = this.#sections.get(id);
    if (existing) return existing;
    const section = SettingsPanel.#el('section', 'settings__section');
    section.dataset.section = id;
    const heading = SettingsPanel.#el('h3', 'settings__section-title', title);
    heading.id = `settings-section-${id}`;
    section.setAttribute('aria-labelledby', heading.id);
    const content = SettingsPanel.#el('div', 'settings__content');
    section.append(heading, content);
    this.#body.append(section);
    this.#sections.set(id, content);
    return content;
  }

  #setOpen(open) {
    this.#open = open;
    this.#drawer.hidden = !open;
    this.#gear.setAttribute('aria-expanded', String(open));
    this.#gear.classList.toggle('is-active', open);
    for (const listener of this.#listeners) listener(open);
  }

  static #gearIcon() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', SettingsPanel.#GEAR_PATH);
    path.setAttribute('fill', 'currentColor');
    svg.append(path);
    return svg;
  }

  static #el(tag, className, text) {
    const el = document.createElement(tag);
    el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }
}
