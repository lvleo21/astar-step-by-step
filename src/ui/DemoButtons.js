import { DemoCatalog } from '../core/DemoCatalog.js';
import { STRINGS } from '../i18n/strings.js';

/**
 * "Ver no jogo" in the algorithm guide: fills each tab's demo slot with what
 * the Demo loads and a button that runs it (Game.playDemo). With a drawn map
 * (mapDirty), the button first asks in place, inside the guide, whether to
 * replace the drawing: Trocar runs the demo, Cancelar (or Esc) keeps
 * everything and leaves the guide open. Leaving the guide drops the question.
 */
export class DemoButtons {
  #game;
  /** @type {Map<string, {button: HTMLButtonElement, confirm: HTMLElement, cancel: HTMLButtonElement}>} */
  #slots = new Map();

  /**
   * @param {import('../core/Game.js').Game} game
   * @param {import('./AlgorithmGuide.js').AlgorithmGuide} guide
   */
  constructor(game, guide) {
    this.#game = game;
    for (const id of DemoCatalog.ids()) {
      const slot = guide.demoSlot(id);
      if (slot) this.#fill(id, slot);
    }
    game.on('screenChanged', () => this.#closeAll());
  }

  /** Run demo `id`, or ask first when the map was drawn on. */
  request(id) {
    if (!this.#game.snapshot().mapDirty) {
      this.#game.playDemo(id);
      return;
    }
    const { button, confirm, cancel } = this.#slots.get(id);
    button.hidden = true;
    confirm.hidden = false;
    cancel.focus();
  }

  #cancel(id) {
    const { button, confirm } = this.#slots.get(id);
    confirm.hidden = true;
    button.hidden = false;
    button.focus();
  }

  #closeAll() {
    for (const { button, confirm } of this.#slots.values()) {
      confirm.hidden = true;
      button.hidden = false;
    }
  }

  #fill(id, slot) {
    const t = STRINGS.guide.demo;
    const text = DemoButtons.#el('p', 'guide__demo-text', `${t.loads[id]} ${t.settingsNote}`);
    text.id = `guide-demo-${id}-text`;

    const button = DemoButtons.#button(t.play, 'screen-card__button screen-card__button--primary guide__demo-play');
    button.setAttribute('aria-describedby', text.id);
    button.addEventListener('click', () => this.request(id));

    const confirm = DemoButtons.#el('div', 'guide__demo-confirm');
    confirm.setAttribute('role', 'group');
    confirm.hidden = true;
    const question = DemoButtons.#el('p', 'guide__demo-question', t.confirm);
    question.id = `guide-demo-${id}-question`;
    confirm.setAttribute('aria-labelledby', question.id);
    const replace = DemoButtons.#button(t.replace, 'screen-card__button screen-card__button--primary');
    replace.addEventListener('click', () => this.#game.playDemo(id));
    const cancel = DemoButtons.#button(t.cancel, 'screen-card__button');
    cancel.addEventListener('click', () => this.#cancel(id));
    const buttons = DemoButtons.#el('div', 'guide__demo-buttons');
    buttons.append(replace, cancel);
    confirm.append(question, buttons);
    // Esc answers the question (Cancelar) instead of closing the guide.
    confirm.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      this.#cancel(id);
    });

    slot.append(text, button, confirm);
    this.#slots.set(id, { button, confirm, cancel });
  }

  static #button(text, className) {
    const button = DemoButtons.#el('button', className, text);
    button.type = 'button';
    return button;
  }

  static #el(tag, className, text) {
    const el = document.createElement(tag);
    el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }
}
