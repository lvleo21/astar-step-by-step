/**
 * Row of toggle buttons where exactly one option is chosen (aria-pressed),
 * labelled as a group. Tab reaches every button, Enter/Space choose one and
 * the arrow keys (plus Home/End) move between them. Arrow keys are kept
 * inside the control so they do not reach the game's shortcuts.
 */
export class SegmentedControl {
  #root;
  #buttons = new Map();
  #value;
  #onChange;

  /**
   * @param {object} options
   * @param {string} options.id base id for the label element
   * @param {string} options.label PT-BR group label
   * @param {Array<{value: unknown, label: string}>} options.options
   * @param {unknown} options.value initially chosen value
   * @param {(value: unknown) => void} options.onChange called when the player picks another option
   */
  constructor({ id, label, options, value, onChange }) {
    this.#onChange = onChange;
    this.#root = document.createElement('div');
    this.#root.className = 'field-row';
    const caption = document.createElement('span');
    caption.className = 'field-row__label';
    caption.id = `${id}-label`;
    caption.textContent = label;
    const group = document.createElement('div');
    group.className = 'segmented';
    group.setAttribute('role', 'group');
    group.setAttribute('aria-labelledby', caption.id);
    for (const option of options) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'segmented__option';
      button.textContent = option.label;
      button.addEventListener('click', () => this.#choose(option.value));
      group.append(button);
      this.#buttons.set(option.value, button);
    }
    group.addEventListener('keydown', (event) => this.#onKeyDown(event));
    this.#root.append(caption, group);
    this.setValue(value);
  }

  get element() {
    return this.#root;
  }

  get value() {
    return this.#value;
  }

  /** Reflect a value chosen elsewhere (no onChange). Unknown values press nothing. */
  setValue(value) {
    this.#value = value;
    for (const [optionValue, button] of this.#buttons) button.setAttribute('aria-pressed', String(optionValue === value));
  }

  /** Change the visible label of one option (e.g. Manhattan ↔ octile). */
  setLabel(value, label) {
    const button = this.#buttons.get(value);
    if (button) button.textContent = label;
  }

  #choose(value) {
    if (value === this.#value) return;
    this.setValue(value);
    this.#onChange(value);
  }

  #onKeyDown(event) {
    const buttons = [...this.#buttons.values()];
    const index = buttons.indexOf(/** @type {HTMLButtonElement} */ (document.activeElement));
    if (index < 0) return;
    const moves = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 };
    let next;
    if (event.key in moves) next = (index + moves[event.key] + buttons.length) % buttons.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = buttons.length - 1;
    else return;
    event.preventDefault();
    event.stopPropagation();
    buttons[next].focus();
  }
}
