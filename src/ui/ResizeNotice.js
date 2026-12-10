import { STRINGS } from '../i18n/strings.js';

/**
 * Non-blocking notice shown inside the interface when the grid no longer
 * fits the window but the player has drawn on the map: "Refazer mapa" or
 * "Manter". It never takes keyboard focus, so the game keeps its keys, and
 * it is announced politely to screen readers.
 */
export class ResizeNotice {
  #root;
  #message;
  #detail;

  /**
   * @param {HTMLElement} container
   * @param {object} handlers
   * @param {() => void} handlers.onRebuild
   * @param {() => void} handlers.onKeep
   */
  constructor(container, { onRebuild, onKeep }) {
    const t = STRINGS.resize;
    this.#root = document.createElement('div');
    this.#root.className = 'resize-notice';
    this.#root.setAttribute('role', 'status');
    this.#root.hidden = true;

    this.#message = document.createElement('p');
    this.#message.className = 'resize-notice__message';
    this.#detail = document.createElement('p');
    this.#detail.className = 'resize-notice__detail';

    const actions = document.createElement('div');
    actions.className = 'resize-notice__actions';
    const rebuild = ResizeNotice.#button(t.rebuild, 'resize-notice__rebuild', onRebuild);
    const keep = ResizeNotice.#button(t.keep, 'resize-notice__keep', onKeep);
    keep.setAttribute('aria-label', t.keepLabel);
    keep.title = t.keepLabel;
    actions.append(rebuild, keep);

    this.#root.append(this.#message, this.#detail, actions);
    container.append(this.#root);
  }

  get element() {
    return this.#root;
  }

  get visible() {
    return !this.#root.hidden;
  }

  /**
   * Show (or refresh) the notice for a rebuild at cols × rows. Focus stays
   * where it is.
   */
  show({ cols, rows }) {
    const detail = STRINGS.resize.detail({ cols, rows });
    if (this.visible && this.#detail.textContent === detail) return;
    this.#message.textContent = STRINGS.resize.notice;
    this.#detail.textContent = detail;
    this.#root.hidden = false;
  }

  hide() {
    if (!this.visible) return;
    // Do not leave focus on a button that is about to disappear.
    if (this.#root.contains(document.activeElement)) /** @type {HTMLElement} */ (document.activeElement).blur();
    this.#root.hidden = true;
    this.#message.textContent = '';
    this.#detail.textContent = '';
  }

  static #button(label, className, onClick) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = className;
    button.textContent = label;
    button.addEventListener('click', () => onClick());
    return button;
  }
}
