import { STRINGS } from '../i18n/strings.js';

/**
 * "Passo" button: advances the search replay by one examined cell. It is
 * only enabled while the game is paused (the core ignores it otherwise).
 */
export class StepButton {
  #button;
  #paused = null;

  /**
   * @param {import('../core/Game.js').Game} game
   * @param {HTMLElement} container
   */
  constructor(game, container) {
    const t = STRINGS.stepMode;
    this.#button = document.createElement('button');
    this.#button.type = 'button';
    this.#button.className = 'step-button';
    this.#button.setAttribute('aria-label', t.stepLabel);
    this.#button.title = t.stepLabel;
    const key = document.createElement('kbd');
    key.textContent = '→';
    key.setAttribute('aria-hidden', 'true');
    this.#button.append(document.createTextNode(`${t.step} `), key);
    this.#button.addEventListener('click', () => game.stepSearch());
    container.append(this.#button);
  }

  get element() {
    return this.#button;
  }

  /** @param {{paused: boolean}} snapshot */
  update({ paused }) {
    if (paused === this.#paused) return;
    this.#paused = paused;
    this.#button.disabled = !paused;
  }
}
