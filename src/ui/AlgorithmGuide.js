import { Screen } from '../core/Screen.js';
import { STRINGS } from '../i18n/strings.js';
import { MiniGrid } from './guide/MiniGrid.js';
import { ScreenCard } from './ScreenCard.js';
import { Tabs } from './Tabs.js';

/**
 * Algorithm guide ("Como funcionam os algoritmos"): six tabs of text,
 * formulas and static mini grids in the shared ScreenCard. It follows the
 * Game's top screen (screenChanged): shown whenever it is 'guide', whoever
 * opened it (title screen or pause menu), and Voltar / Esc call game.back().
 * The active tab is UI-only state, kept while the guide is closed.
 *
 * Every tab but "Como a busca funciona" ends with an empty demo slot
 * (demoSlot(id)), where the "Ver no jogo" button of the Demos goes.
 */
export class AlgorithmGuide {
  static ID = 'algorithm-guide';

  /**
   * Content of each tab, in order. Text keys point into STRINGS.guide.pages[tab];
   * figure ids into GuideFigures. `demo` marks the tabs that get a demo slot.
   */
  static #PAGES = Object.freeze([
    {
      id: 'search',
      demo: false,
      blocks: [
        ['p', 'intro'],
        ['steps', 'steps'],
        ['p', 'end'],
        ['h', 'numbersTitle'],
        ['terms', 'numbers'],
        ['formula', 'formula'],
        ['p', 'priority'],
        ['figure', 'searchStep'],
        ['p', 'inGame'],
      ],
    },
    {
      id: 'astar',
      demo: true,
      blocks: [
        ['p', 'intro'],
        ['formula', 'formula'],
        ['figure', 'astarU'],
        ['p', 'guarantee'],
        ['p', 'family'],
      ],
    },
    {
      id: 'dijkstra',
      demo: true,
      blocks: [
        ['p', 'intro'],
        ['formula', 'formula'],
        ['figure', 'dijkstraWave'],
        ['p', 'guarantee'],
        ['figure', 'dijkstraU'],
        ['p', 'tie'],
      ],
    },
    {
      id: 'greedy',
      demo: true,
      blocks: [
        ['p', 'intro'],
        ['formula', 'formula'],
        ['p', 'tradeoff'],
        ['figure', 'greedyTrap'],
        ['figure', 'greedyMud'],
        ['p', 'when'],
      ],
    },
    {
      id: 'heuristics',
      demo: true,
      blocks: [
        ['p', 'intro'],
        ['p', 'axes'],
        ['p', 'manhattan'],
        ['formula', 'manhattanFormula'],
        ['p', 'octile'],
        ['formula', 'octileFormula'],
        ['p', 'euclidean'],
        ['formula', 'euclideanFormula'],
        ['figure', 'heuristics'],
        ['p', 'inGame'],
        ['h', 'diagonalTitle'],
        ['p', 'diagonal'],
        ['figure', 'diagonalSteps'],
      ],
    },
    {
      id: 'costs',
      demo: true,
      blocks: [
        ['p', 'intro'],
        ['terrains'],
        ['p', 'diagonal'],
        ['p', 'routes'],
        ['h', 'admissibleTitle'],
        ['p', 'admissible'],
        ['p', 'adjust'],
        ['formula', 'formula'],
        ['p', 'unadjusted'],
        ['figure', 'roadGuess'],
      ],
    },
  ]);

  #card;
  #tabs;
  #back;
  /** @type {Map<string, HTMLElement>} */
  #demoSlots = new Map();
  #shownTab = null;

  /**
   * @param {import('../core/Game.js').Game} game
   * @param {HTMLElement} container
   */
  constructor(game, container) {
    const t = STRINGS.guide;
    this.#card = new ScreenCard(container, {
      id: AlgorithmGuide.ID,
      title: t.title,
      className: 'guide-screen',
      onEscape: () => game.back(),
    });
    this.#tabs = new Tabs({ id: AlgorithmGuide.ID, label: t.tabsLabel });
    for (const page of AlgorithmGuide.#PAGES) this.#fill(page, this.#tabs.add(page.id, t.tabs[page.id]));
    // The panels scroll as one box: focusable for the keyboard, back to the top on a new tab.
    this.#tabs.panels.tabIndex = 0;
    this.#shownTab = this.#tabs.active;
    const onTabChange = () => this.#scrollToTopOnNewTab();
    this.#tabs.list.addEventListener('click', onTabChange);
    this.#tabs.list.addEventListener('keydown', onTabChange);
    this.#card.body.append(this.#tabs.list, this.#tabs.panels);

    this.#back = document.createElement('button');
    this.#back.type = 'button';
    this.#back.className = 'screen-card__button screen-card__button--primary';
    this.#back.textContent = t.back;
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

  /** Select a tab (UI state only). */
  selectTab(id) {
    this.#tabs.select(id);
    this.#scrollToTopOnNewTab();
  }

  /**
   * Empty element at the end of a tab where the "Ver no jogo" button goes
   * (Demos). Null for "Como a busca funciona", which has no Demo.
   * @param {string} id tab id: astar, dijkstra, greedy, heuristics or costs
   * @returns {HTMLElement|null}
   */
  demoSlot(id) {
    return this.#demoSlots.get(id) ?? null;
  }

  #render(screen) {
    if (screen !== Screen.GUIDE) {
      this.#card.hide();
      return;
    }
    if (this.#card.isOpen) return;
    this.#card.show(this.#tabs.activeTab ?? undefined);
  }

  #scrollToTopOnNewTab() {
    if (this.#tabs.active === this.#shownTab) return;
    this.#shownTab = this.#tabs.active;
    this.#tabs.panels.scrollTop = 0;
  }

  #fill({ id, demo, blocks }, panel) {
    const text = STRINGS.guide.pages[id];
    panel.classList.add('guide');
    for (const [kind, key] of blocks) panel.append(AlgorithmGuide.#block(kind, key === undefined ? undefined : text[key], key));
    if (demo) {
      const slot = AlgorithmGuide.#el('div', 'guide__demo');
      slot.dataset.demo = id;
      this.#demoSlots.set(id, slot);
      panel.append(slot);
    }
  }

  static #block(kind, content, key) {
    switch (kind) {
      case 'p':
        return AlgorithmGuide.#el('p', 'guide__text', content);
      case 'h':
        return AlgorithmGuide.#el('h3', 'guide__heading', content);
      case 'formula':
        return AlgorithmGuide.#el('p', 'guide__formula', content);
      case 'steps': {
        const list = AlgorithmGuide.#el('ol', 'guide__steps');
        for (const item of content) list.append(AlgorithmGuide.#el('li', 'guide__step', item));
        return list;
      }
      case 'terms': {
        // "g: text" items: the letter before the colon is the term.
        const list = AlgorithmGuide.#el('ul', 'guide__terms');
        for (const item of content) {
          const [term, ...rest] = item.split(': ');
          const li = AlgorithmGuide.#el('li', 'guide__term');
          li.append(AlgorithmGuide.#el('strong', 'guide__term-name', term), `: ${rest.join(': ')}`);
          list.append(li);
        }
        return list;
      }
      case 'figure':
        return MiniGrid.figure(key);
      case 'terrains':
        return MiniGrid.terrains();
      default:
        throw new RangeError(`Unknown guide block: ${kind}`);
    }
  }

  static #el(tag, className, text) {
    const el = document.createElement(tag);
    el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }
}
