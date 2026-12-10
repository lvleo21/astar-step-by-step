import { Screen } from '../core/Screen.js';
import { STRINGS } from '../i18n/strings.js';
import { PauseMenu } from './PauseMenu.js';

/**
 * Gear button in the top-right corner: opens the pause menu, or goes back
 * when the menu is the top screen. aria-expanded follows screenChanged.
 */
export class GearButton {
  static #PATH =
    'M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.5.5 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22' +
    'l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.48.48 0 0 0-.48-.41h-3.84a.47.47 0 0 0-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94' +
    'l-2.39-.96a.48.48 0 0 0-.59.22L2.74 8.87a.47.47 0 0 0 .12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58' +
    'a.5.5 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84' +
    'c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32a.49.49 0 0 0-.12-.61z' +
    'M12 15.6A3.6 3.6 0 1 1 12 8.4a3.6 3.6 0 0 1 0 7.2z';

  #button;

  /**
   * @param {import('../core/Game.js').Game} game
   * @param {HTMLElement} container
   */
  constructor(game, container) {
    const t = STRINGS.settings;
    this.#button = document.createElement('button');
    this.#button.type = 'button';
    this.#button.className = 'settings-gear';
    this.#button.setAttribute('aria-label', t.open);
    this.#button.title = t.open;
    this.#button.setAttribute('aria-controls', PauseMenu.ID);
    this.#button.append(GearButton.#icon());
    this.#button.addEventListener('click', () => {
      if (game.screen === Screen.MENU) game.back();
      else game.openScreen(Screen.MENU);
    });
    container.append(this.#button);
    game.on('screenChanged', ({ screen }) => this.#render(screen));
    this.#render(game.screen);
  }

  get element() {
    return this.#button;
  }

  #render(screen) {
    const open = screen === Screen.MENU;
    this.#button.setAttribute('aria-expanded', String(open));
    this.#button.classList.toggle('is-active', open);
  }

  static #icon() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', GearButton.#PATH);
    path.setAttribute('fill', 'currentColor');
    svg.append(path);
    return svg;
  }
}
