import { STRINGS } from '../i18n/strings.js';

/**
 * "Jogo" section of the settings panel: general game options. For now the
 * creative-mode switch (same as the C key); later features (cell size,
 * theme) append their controls through addControl().
 */
export class GameSection {
  #game;
  #container;
  #creative;

  /**
   * @param {import('../core/Game.js').Game} game
   * @param {import('./SettingsPanel.js').SettingsPanel} panel
   */
  constructor(game, panel) {
    this.#game = game;
    this.#container = panel.addSection('game', STRINGS.gameSection.title);
    this.#creative = this.addCheckbox(STRINGS.gameSection.creative, STRINGS.gameSection.creativeHint, (checked) =>
      game.setSetting('creative', checked),
    );
  }

  /** Append any control element to the section. */
  addControl(element) {
    this.#container.append(element);
    return element;
  }

  /**
   * Append a labelled checkbox.
   * @param {string} label
   * @param {string} hint
   * @param {(checked: boolean) => void} onChange
   * @returns {HTMLInputElement}
   */
  addCheckbox(label, hint, onChange) {
    const wrapper = document.createElement('label');
    wrapper.className = 'settings__check';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.addEventListener('change', () => onChange(input.checked));
    const text = document.createElement('span');
    text.textContent = label;
    const small = document.createElement('small');
    small.textContent = hint;
    text.append(small);
    wrapper.append(input, text);
    this.addControl(wrapper);
    return input;
  }

  /** Keep the controls in sync with settings changed elsewhere (e.g. the C key). */
  update(snapshot) {
    const creative = Boolean(snapshot.settings.creative);
    if (this.#creative.checked !== creative) this.#creative.checked = creative;
  }

  get game() {
    return this.#game;
  }
}
