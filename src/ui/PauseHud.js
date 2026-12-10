import { STRINGS } from '../i18n/strings.js';
import { StepButton } from './StepButton.js';

/**
 * Pause bar shown only in a light pause (paused with no screen open): a
 * clear "Pausado" badge, the step-mode progress, the Passo button and
 * Continuar.
 */
export class PauseHud {
  #root;
  #progress;
  #stepButton;
  #lastKey = '';

  /**
   * @param {import('../core/Game.js').Game} game
   * @param {HTMLElement} container
   */
  constructor(game, container) {
    const t = STRINGS.stepMode;
    this.#root = document.createElement('div');
    this.#root.className = 'pause-hud';
    this.#root.hidden = true;

    const badge = document.createElement('span');
    badge.className = 'pause-hud__badge';
    badge.textContent = t.badge;

    this.#progress = document.createElement('span');
    this.#progress.className = 'pause-hud__progress';

    const actions = document.createElement('div');
    actions.className = 'pause-hud__actions';
    this.#stepButton = new StepButton(game, actions);
    const resume = document.createElement('button');
    resume.type = 'button';
    resume.className = 'pause-hud__resume';
    resume.textContent = t.resume;
    resume.setAttribute('aria-label', t.resumeLabel);
    resume.title = t.resumeLabel;
    resume.addEventListener('click', () => game.resume());
    actions.append(resume);

    this.#root.append(badge, this.#progress, actions);
    container.append(this.#root);
  }

  /** Refresh from a Game snapshot; touches the DOM only when something changed. */
  update(snapshot) {
    const { searchStep } = snapshot;
    const lightPause = snapshot.paused && snapshot.screen === null;
    this.#stepButton.update(snapshot);
    const key = lightPause ? (searchStep ? `${searchStep.index}/${searchStep.total}` : '-') : '';
    if (key === this.#lastKey) return;
    this.#lastKey = key;
    this.#root.hidden = !lightPause;
    this.#progress.textContent = searchStep ? STRINGS.stepMode.progress({ index: searchStep.index + 1, total: searchStep.total }) : '';
    this.#progress.hidden = !searchStep;
  }
}
