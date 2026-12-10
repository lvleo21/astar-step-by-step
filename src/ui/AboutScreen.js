import { Screen } from '../core/Screen.js';
import { Tool } from '../core/Tool.js';
import { STRINGS } from '../i18n/strings.js';
import { ScreenCard } from './ScreenCard.js';

/**
 * About screen: what the game is, where the idea comes from (the "A* passo
 * a passo" article and the 1968 A* paper), the keyboard shortcuts and the
 * credits, in the shared ScreenCard. It follows the Game's top screen
 * (screenChanged): shown whenever it is 'about', whoever opened it, and
 * Voltar / Esc call game.back(). The body scrolls when the text is taller
 * than the card, and it can take focus so the keyboard can scroll it.
 */
export class AboutScreen {
  static ID = 'about-screen';

  #card;
  #back;

  /**
   * @param {import('../core/Game.js').Game} game
   * @param {HTMLElement} container
   */
  constructor(game, container) {
    const t = STRINGS.about;
    this.#card = new ScreenCard(container, {
      id: AboutScreen.ID,
      title: t.title,
      className: 'about-screen',
      onEscape: () => game.back(),
    });
    const body = this.#card.body;
    body.tabIndex = 0;
    body.append(
      AboutScreen.#section(t.gameTitle, ...t.game.map((text) => AboutScreen.#el('p', 'about__text', text))),
      AboutScreen.#section(t.ideaTitle, ...t.idea.map((text) => AboutScreen.#el('p', 'about__text', text))),
      AboutScreen.#section(
        t.shortcutsTitle,
        AboutScreen.#shortcuts(t.shortcutGroups.play, t.shortcuts.play),
        AboutScreen.#shortcuts(t.shortcutGroups.creative, t.shortcuts.creative),
      ),
      AboutScreen.#section(t.creditsTitle, ...AboutScreen.#credits()),
    );

    this.#back = AboutScreen.#el('button', 'screen-card__button screen-card__button--primary', t.back);
    this.#back.type = 'button';
    this.#back.title = t.backHint;
    this.#back.addEventListener('click', () => game.back());
    this.#card.actions.append(this.#back);

    game.on('screenChanged', ({ screen }) => this.#render(screen));
    this.#render(game.screen);
  }

  get isOpen() {
    return this.#card.isOpen;
  }

  get element() {
    return this.#card.element;
  }

  #render(screen) {
    if (screen !== Screen.ABOUT) {
      this.#card.hide();
      return;
    }
    if (this.#card.isOpen) return;
    this.#card.body.scrollTop = 0;
    this.#card.show(this.#back);
  }

  static #section(title, ...content) {
    const section = AboutScreen.#el('section', 'about__section');
    section.append(AboutScreen.#el('h3', 'about__heading', title), ...content);
    return section;
  }

  /** A titled list of shortcuts: the keys in a <dt>, what they do in the <dd>. */
  static #shortcuts(title, rows) {
    const group = AboutScreen.#el('div', 'about__shortcuts');
    const list = AboutScreen.#el('dl', 'about__keys');
    for (const { keys, action } of rows) {
      const term = AboutScreen.#el('dt', 'about__combo');
      keys.forEach((alternative, i) => {
        if (i > 0) term.append(AboutScreen.#el('span', 'about__or', ` ${STRINGS.about.or} `));
        term.append(AboutScreen.#keyCaps(alternative));
      });
      list.append(term, AboutScreen.#el('dd', 'about__action', action));
    }
    group.append(AboutScreen.#el('h4', 'about__subheading', title), list);
    return group;
  }

  /**
   * Key caps for one alternative: "Ctrl+Z" is a combo (keys joined by "+"),
   * "W A S D" keys side by side. {keys, spoken} shows the caps but lets
   * screen readers hear the spoken name instead (arrow glyphs). A function
   * gets the number of hotbar tools, so the digit range follows the hotbar.
   */
  static #keyCaps(alternative) {
    const spec = typeof alternative === 'function' ? alternative({ last: Tool.IDS.length }) : alternative;
    const { keys, spoken } = typeof spec === 'string' ? { keys: spec, spoken: null } : spec;
    const wrap = AboutScreen.#el('span', 'about__caps');
    for (const [i, key] of keys.split(' ').entries()) {
      if (i > 0) wrap.append(' ');
      key.split('+').forEach((part, j) => {
        if (j > 0) wrap.append(AboutScreen.#el('span', 'about__plus', '+'));
        wrap.append(AboutScreen.#el('kbd', 'about__key', part));
      });
    }
    if (spoken === null) return wrap;
    wrap.setAttribute('aria-hidden', 'true');
    const both = AboutScreen.#el('span', 'about__caps-group');
    both.append(wrap, AboutScreen.#el('span', 'about__spoken', spoken));
    return both;
  }

  static #credits() {
    const t = STRINGS.about;
    const repo = AboutScreen.#el('p', 'about__text');
    const link = /** @type {HTMLAnchorElement} */ (AboutScreen.#el('a', 'about__link', t.repoText));
    link.href = t.repoUrl;
    link.target = '_blank';
    link.rel = 'noopener';
    link.append(AboutScreen.#el('span', 'about__new-tab', ` ${t.newTab}`));
    repo.append(`${t.repoLabel} `, link);
    return [AboutScreen.#el('p', 'about__text', t.fonts), AboutScreen.#el('p', 'about__text', t.author), repo];
  }

  static #el(tag, className, text) {
    const el = document.createElement(tag);
    el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }
}
