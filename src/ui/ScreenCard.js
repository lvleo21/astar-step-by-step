/**
 * Centred card over a translucent black backdrop: the shell every screen
 * uses (pause menu now; title screen, about and the algorithm guide later).
 * It is a modal dialog (role="dialog", aria-modal): while shown, focus stays
 * inside the card, Esc calls onEscape (even from a form control) and hiding
 * gives focus back to where it was before. The card knows nothing about the
 * game: its owner decides when to show() and hide() it and fills the title,
 * body and actions. On narrow screens it takes the whole screen (CSS).
 */
export class ScreenCard {
  static #FOCUSABLE =
    'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

  #backdrop;
  #card;
  #title;
  #body;
  #actions;
  #onEscape;
  #returnFocus = null;
  #onFocusIn = (event) => this.#keepFocusInside(event);

  /**
   * @param {HTMLElement} container element the backdrop is appended to
   * @param {object} options
   * @param {string} options.id id of the card (aria-controls of the buttons that open it)
   * @param {string} [options.title] PT-BR heading from strings.js
   * @param {string} [options.className] extra class for the card (e.g. a screen modifier)
   * @param {() => void} [options.onEscape] Esc pressed anywhere inside the card
   */
  constructor(container, { id, title = '', className = '', onEscape = () => {} }) {
    this.#onEscape = onEscape;
    this.#backdrop = ScreenCard.#el('div', 'screen-backdrop');
    this.#backdrop.hidden = true;

    this.#card = ScreenCard.#el('section', `screen-card${className ? ` ${className}` : ''}`);
    this.#card.id = id;
    this.#card.setAttribute('role', 'dialog');
    this.#card.setAttribute('aria-modal', 'true');
    this.#card.tabIndex = -1;

    const header = ScreenCard.#el('header', 'screen-card__header');
    this.#title = ScreenCard.#el('h2', 'screen-card__title', title);
    this.#title.id = `${id}-title`;
    this.#card.setAttribute('aria-labelledby', this.#title.id);
    header.append(this.#title);

    this.#body = ScreenCard.#el('div', 'screen-card__body');
    this.#actions = ScreenCard.#el('footer', 'screen-card__actions');
    this.#card.append(header, this.#body, this.#actions);
    this.#card.addEventListener('keydown', (event) => this.#onKeyDown(event));
    this.#backdrop.append(this.#card);
    container.append(this.#backdrop);
  }

  /** Area between the title and the actions; it scrolls when the content is tall. */
  get body() {
    return this.#body;
  }

  /** Row of buttons at the bottom of the card. */
  get actions() {
    return this.#actions;
  }

  get element() {
    return this.#card;
  }

  get isOpen() {
    return !this.#backdrop.hidden;
  }

  set title(text) {
    this.#title.textContent = text;
  }

  /**
   * Show the card and move focus into it.
   * @param {HTMLElement} [focus] element to focus (default: the first focusable one)
   */
  show(focus) {
    if (!this.isOpen) {
      const active = document.activeElement;
      this.#returnFocus = active instanceof HTMLElement && active !== document.body ? active : null;
      this.#backdrop.hidden = false;
      document.addEventListener('focusin', this.#onFocusIn);
    }
    (focus ?? this.#focusables()[0] ?? this.#card).focus();
  }

  /** Hide the card and give focus back to where it was before show(). */
  hide() {
    if (!this.isOpen) return;
    const focusInside = this.#card.contains(document.activeElement);
    this.#backdrop.hidden = true;
    document.removeEventListener('focusin', this.#onFocusIn);
    const target = this.#returnFocus;
    this.#returnFocus = null;
    if ((focusInside || document.activeElement === document.body) && target?.isConnected) target.focus();
  }

  #focusables() {
    return [...this.#card.querySelectorAll(ScreenCard.#FOCUSABLE)].filter((el) => el.getClientRects().length > 0);
  }

  #onKeyDown(event) {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      this.#onEscape();
    } else if (event.key === 'Tab') {
      this.#wrapTab(event);
    }
  }

  /** Tab from the last focusable element goes to the first one, Shift+Tab the other way round. */
  #wrapTab(event) {
    const items = this.#focusables();
    if (!items.length) return;
    const first = items[0];
    const last = items.at(-1);
    const active = document.activeElement;
    if (event.shiftKey && (active === first || active === this.#card)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  /**
   * Focus that lands outside the card (a click on the field, a corner button)
   * comes back in. Focus moving into another screen card is left alone: when
   * one screen replaces another, the new one may show before the old one hides.
   */
  #keepFocusInside(event) {
    if (this.#card.contains(event.target)) return;
    if (event.target instanceof Element && event.target.closest('.screen-card')) return;
    (this.#focusables()[0] ?? this.#card).focus();
  }

  static #el(tag, className, text) {
    const el = document.createElement(tag);
    el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }
}
