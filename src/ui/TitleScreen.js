import { Screen } from '../core/Screen.js';
import { STRINGS } from '../i18n/strings.js';
import { ScreenCard } from './ScreenCard.js';

/**
 * Title screen: the game's name and Iniciar, Sobre, Configurações and Como
 * funcionam os algoritmos, in the shared ScreenCard over the paused field.
 * It follows the Game's top screen (screenChanged): shown while it is
 * 'title'. Every button is a Game command; Enter starts the game unless
 * focus is on another button, and Esc does nothing here.
 *
 * While the title screen is the bottom of the stack (the title screen and
 * the screens opened from it), the container gets the `is-title-flow` class:
 * CSS then hides the narrator, the gear, the pause bar, the hotbar and the
 * D-pad, so only the sound buttons stay in the corner.
 */
export class TitleScreen {
  static ID = 'title-screen';
  static FLOW_CLASS = 'is-title-flow';

  #game;
  #container;
  #card;
  #start;
  /** Button that opened the screen on top, to focus again when coming back. */
  #opener = null;
  #inFlow = false;

  /**
   * @param {import('../core/Game.js').Game} game
   * @param {HTMLElement} container
   */
  constructor(game, container) {
    const t = STRINGS.titleScreen;
    this.#game = game;
    this.#container = container;
    this.#card = new ScreenCard(container, { id: TitleScreen.ID, title: STRINGS.title, className: 'title-screen', onEscape: () => {} });

    const tagline = document.createElement('p');
    tagline.className = 'title-screen__tagline';
    tagline.textContent = t.tagline;

    const menu = document.createElement('nav');
    menu.className = 'title-screen__menu';
    menu.setAttribute('aria-label', t.menuLabel);
    this.#start = this.#button(t.start, t.startHint, () => game.start(), true);
    menu.append(
      this.#start,
      this.#button(t.about, t.aboutHint, () => game.openScreen(Screen.ABOUT)),
      this.#button(t.settings, t.settingsHint, () => game.openScreen(Screen.SETTINGS)),
      this.#button(t.guide, t.guideHint, () => game.openScreen(Screen.GUIDE)),
    );
    this.#card.body.append(tagline, menu);
    this.#card.actions.hidden = true;
    // On window, so Enter also works with focus outside the card (on the page before the first click).
    window.addEventListener('keydown', (event) => this.#onKeyDown(event));

    game.on('screenChanged', ({ screen, previous }) => this.#render(screen, previous));
    this.#render(game.screen, null);
  }

  get isOpen() {
    return this.#card.isOpen;
  }

  get element() {
    return this.#card.element;
  }

  #render(screen, previous) {
    // The title flow lasts from the title screen until the stack is empty again.
    this.#inFlow = screen === Screen.TITLE || (this.#inFlow && screen !== null);
    this.#container.classList.toggle(TitleScreen.FLOW_CLASS, this.#inFlow);
    if (screen !== Screen.TITLE) {
      this.#card.hide();
      return;
    }
    const back = previous !== null && this.#opener?.isConnected;
    this.#card.show(back ? this.#opener : this.#start);
    this.#opener = null;
  }

  /** Enter = Iniciar, unless another button (or link) has focus: then it presses that one. */
  #onKeyDown(event) {
    if (event.defaultPrevented || event.key !== 'Enter' || event.repeat) return;
    if (this.#game.screen !== Screen.TITLE) return;
    const target = event.target instanceof Element ? event.target : null;
    if (target !== this.#start && target?.closest('button, a[href], input, select, textarea')) return;
    event.preventDefault();
    this.#game.start();
  }

  #button(text, title, onClick, primary = false) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `screen-card__button title-screen__button${primary ? ' screen-card__button--primary' : ''}`;
    button.textContent = text;
    button.title = title;
    button.addEventListener('click', () => {
      this.#opener = button;
      onClick();
    });
    return button;
  }
}
