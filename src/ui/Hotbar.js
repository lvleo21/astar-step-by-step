import { STRINGS } from '../i18n/strings.js';
import { HotbarSlots } from './HotbarSlots.js';

/**
 * Inventory-style toolbar at the bottom centre of the field, visible only in
 * creative mode. Each slot shows a swatch, its PT-BR label and its shortcut;
 * the selected tool is highlighted. Slots come from a list (HotbarSlots).
 */
export class Hotbar {
  #game;
  #slots;
  #root;
  /** @type {{slot: import('./HotbarSlots.js').HotbarSlot, button: HTMLButtonElement, swatch: HTMLElement, label: HTMLElement}[]} */
  #items = [];
  #lastState = '';

  /**
   * @param {HTMLElement} container element the hotbar is appended to
   * @param {import('../core/Game.js').Game} game
   * @param {import('./HotbarSlots.js').HotbarSlot[]} [slots]
   */
  constructor(container, game, slots = HotbarSlots.defaults()) {
    this.#game = game;
    this.#slots = slots;
    this.#root = Hotbar.#el('nav', 'hotbar');
    this.#root.setAttribute('aria-label', STRINGS.creative.hotbar);
    this.#root.hidden = true;

    let group = null;
    for (const slot of slots) {
      if (group !== null && slot.group !== group) this.#root.append(Hotbar.#el('span', 'hotbar__divider'));
      group = slot.group;
      this.#root.append(this.#buildSlot(slot));
    }
    container.append(this.#root);
  }

  /** The hotbar element (for layout by other adapters). */
  get element() {
    return this.#root;
  }

  /**
   * Register each slot's shortcut. Shortcuts only act in creative mode.
   * @param {import('./KeyboardInput.js').KeyboardInput} keyboard
   */
  bindKeys(keyboard) {
    for (const slot of this.#slots) {
      const combos = [...(slot.code ? [{ code: slot.code }] : []), ...(slot.shortcuts ?? [])];
      for (const { code, ...options } of combos) {
        keyboard.bind(
          code,
          () => {
            if (this.#game.getSetting('creative')) slot.activate(this.#game);
          },
          options,
        );
      }
    }
    return this;
  }

  /** Refresh from a Game snapshot; touches the DOM only when something changed. */
  update(snapshot) {
    const { settings } = snapshot;
    const states = this.#items.map(({ slot }) => [
      slot.label(settings),
      slot.selected(settings),
      slot.variant?.(settings) ?? '',
      slot.enabled?.(snapshot) ?? true,
    ]);
    const key = JSON.stringify([settings.creative, states]);
    if (key === this.#lastState) return;
    this.#lastState = key;
    this.#root.hidden = !settings.creative;
    this.#items.forEach(({ slot, button, swatch, label }, i) => {
      const [text, selected, variant, enabled] = states[i];
      button.disabled = !enabled;
      label.textContent = text;
      button.title = slot.keyLabel ? `${text} (${STRINGS.creative.shortcut({ key: slot.keyLabel })})` : text;
      button.classList.toggle('is-selected', selected);
      if (slot.group === 'tools') button.setAttribute('aria-pressed', String(selected));
      swatch.className = `hotbar__swatch hotbar__swatch--${slot.id}${variant ? ` hotbar__swatch--${variant}` : ''}`;
    });
  }

  #buildSlot(slot) {
    const button = /** @type {HTMLButtonElement} */ (Hotbar.#el('button', 'hotbar__slot'));
    button.type = 'button';
    button.dataset.slot = slot.id;
    const swatch = Hotbar.#el('span', `hotbar__swatch hotbar__swatch--${slot.id}`);
    swatch.setAttribute('aria-hidden', 'true');
    const label = Hotbar.#el('span', 'hotbar__label');
    button.append(swatch, label);
    if (slot.keyLabel) {
      const key = Hotbar.#el('kbd', 'hotbar__key', slot.keyLabel);
      key.setAttribute('aria-hidden', 'true');
      button.append(key);
      button.setAttribute('aria-keyshortcuts', slot.keyLabel);
    }
    button.addEventListener('click', () => slot.activate(this.#game));
    this.#items.push({ slot, button, swatch, label });
    return button;
  }

  static #el(tag, className, text) {
    const el = document.createElement(tag);
    el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }
}
