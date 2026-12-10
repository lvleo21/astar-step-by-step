import { Screen } from '../core/Screen.js';
import { STRINGS } from '../i18n/strings.js';
import { ScreenCard } from './ScreenCard.js';
import { Tabs } from './Tabs.js';

/**
 * Pause menu: the settings tabs (Busca · Mapas · Jogo · Som) in a centred
 * ScreenCard, with Continuar, Passo a passo and Tela inicial. It follows the
 * Game's top screen (screenChanged): shown while it is 'menu' or 'settings',
 * hidden otherwise, and every button goes through Game commands. Other
 * features fill the tabs through addTab(id, label), which returns the panel
 * to fill.
 *
 * The settings screen opened from the title screen shows the same tabs
 * without the game buttons: only Voltar, which goes back to the title screen.
 * Every other button in the actions row is a game button.
 */
export class PauseMenu {
  static ID = 'pause-menu';

  /** Screens this card renders: title and whether the game buttons show. */
  static #MODES = Object.freeze({
    [Screen.MENU]: Object.freeze({ title: STRINGS.pauseMenu.title, actions: true }),
    [Screen.SETTINGS]: Object.freeze({ title: STRINGS.titleScreen.settingsTitle, actions: false }),
  });

  #game;
  #card;
  #tabs;
  #resume;
  /** Voltar, shown instead of the game buttons on the settings screen. */
  #back;

  /**
   * @param {import('../core/Game.js').Game} game
   * @param {HTMLElement} container
   */
  constructor(game, container) {
    const t = STRINGS.pauseMenu;
    this.#game = game;
    this.#card = new ScreenCard(container, { id: PauseMenu.ID, className: 'pause-menu', onEscape: () => game.back() });
    this.#tabs = new Tabs({ id: PauseMenu.ID, label: t.tabsLabel });
    this.#card.body.append(this.#tabs.list, this.#tabs.panels);

    this.#resume = PauseMenu.#button('screen-card__button screen-card__button--primary', t.resume, t.resumeHint, () => game.back());
    const step = PauseMenu.#button('screen-card__button', t.stepMode, t.stepModeHint, () => game.enterStepMode());
    this.#card.actions.append(this.#resume, step);
    const title = STRINGS.titleScreen;
    const toTitle = PauseMenu.#button('screen-card__button', title.toTitle, title.toTitleHint, () => game.goToTitle());
    this.#back = PauseMenu.#button('screen-card__button screen-card__button--primary', title.back, title.backHint, () => game.back());
    this.#card.actions.append(toTitle, this.#back);

    game.on('screenChanged', ({ screen }) => this.#render(screen));
    this.#render(game.screen);
  }

  /**
   * Add (or get) a tab; tabs appear in the order they were first added.
   * @param {string} id stable identifier, e.g. 'search'
   * @param {string} label PT-BR tab label from strings.js
   * @returns {HTMLElement} the panel to fill
   */
  addTab(id, label) {
    return this.#tabs.add(id, label);
  }

  get isOpen() {
    return this.#card.isOpen;
  }

  /** Select a tab (UI state only). */
  selectTab(id) {
    this.#tabs.select(id);
  }

  #render(screen) {
    const mode = PauseMenu.#MODES[screen];
    if (!mode) {
      this.#card.hide();
      return;
    }
    this.#card.title = mode.title;
    for (const button of this.#card.actions.children) {
      /** @type {HTMLElement} */ (button).hidden = mode.actions === (button === this.#back);
    }
    this.#card.show(mode.actions ? this.#resume : (this.#tabs.activeTab ?? undefined));
  }

  static #button(className, text, title, onClick) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = className;
    button.textContent = text;
    button.title = title;
    button.addEventListener('click', onClick);
    return button;
  }
}
