import { STRINGS } from '../i18n/strings.js';
import { SegmentedControl } from './SegmentedControl.js';

/**
 * "Busca" section of the settings panel: algorithm, heuristic, diagonal,
 * unadjusted guess and wave speed. Every change goes through
 * Game.setSetting (which recomputes the route), and the controls follow
 * settingsChanged so they also reflect changes made elsewhere.
 */
export class SearchSettingsSection {
  /** Wave speed presets: time the wave takes to replay a whole search (ms). */
  static WAVE_SPEEDS = Object.freeze([
    Object.freeze({ id: 'instant', ms: 0 }),
    Object.freeze({ id: 'fast', ms: 300 }),
    Object.freeze({ id: 'medium', ms: 1000 }),
    Object.freeze({ id: 'slow', ms: 2500 }),
  ]);

  #game;
  #strategy;
  #heuristic;
  #wave;
  #checkboxes = {};

  /**
   * @param {import('../core/Game.js').Game} game
   * @param {HTMLElement} container section content from SettingsPanel.addSection
   */
  constructor(game, container) {
    this.#game = game;
    const t = STRINGS.searchSettings;
    const set = (key) => (value) => game.setSetting(key, value);

    this.#strategy = new SegmentedControl({
      id: 'setting-strategy',
      label: t.algorithm,
      options: Object.entries(STRINGS.strategies).map(([value, label]) => ({ value, label })),
      value: game.getSetting('strategy'),
      onChange: set('strategy'),
    });
    this.#heuristic = new SegmentedControl({
      id: 'setting-heuristic',
      label: t.heuristic,
      options: [
        { value: 'manhattan', label: t.heuristics.manhattan },
        { value: 'euclidean', label: t.heuristics.euclidean },
      ],
      value: game.getSetting('heuristic'),
      onChange: set('heuristic'),
    });
    const diagonal = this.#checkbox('diagonal', t.diagonal, t.diagonalHint);
    // The setting is "adjust the guess"; the checkbox is its opposite, "guess without adjustment".
    const adjust = this.#checkbox('adjustHeuristic', t.adjust, t.adjustHint, { inverted: true });
    this.#wave = new SegmentedControl({
      id: 'setting-wave',
      label: t.waveSpeed,
      options: SearchSettingsSection.WAVE_SPEEDS.map(({ id, ms }) => ({ value: ms, label: t.waveSpeeds[id] })),
      value: game.getSetting('waveDurationMs'),
      onChange: set('waveDurationMs'),
    });

    container.append(this.#strategy.element, this.#heuristic.element, diagonal, adjust, this.#wave.element);
    this.#syncHeuristicLabel();
    game.on('settingsChanged', ({ key }) => this.#sync(key));
  }

  #sync(key) {
    const value = this.#game.getSetting(key);
    if (key === 'strategy') this.#strategy.setValue(value);
    else if (key === 'heuristic') this.#heuristic.setValue(value);
    else if (key === 'waveDurationMs') this.#wave.setValue(value);
    else if (this.#checkboxes[key]) {
      const { input, inverted } = this.#checkboxes[key];
      input.checked = inverted ? !value : value;
    }
    if (key === 'diagonal') this.#syncHeuristicLabel();
  }

  /** Manhattan turns octile when the diagonal is on. */
  #syncHeuristicLabel() {
    const t = STRINGS.searchSettings.heuristics;
    this.#heuristic.setLabel('manhattan', this.#game.getSetting('diagonal') ? t.octile : t.manhattan);
  }

  #checkbox(key, label, hint, { inverted = false } = {}) {
    const id = `setting-${key}`;
    const row = document.createElement('div');
    row.className = 'check-row';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.id = id;
    input.className = 'check-row__input';
    input.checked = inverted ? !this.#game.getSetting(key) : this.#game.getSetting(key);
    input.setAttribute('aria-describedby', `${id}-hint`);
    input.addEventListener('change', () => this.#game.setSetting(key, inverted ? !input.checked : input.checked));
    const text = document.createElement('label');
    text.className = 'check-row__label';
    text.htmlFor = id;
    text.textContent = label;
    const help = document.createElement('p');
    help.className = 'check-row__hint';
    help.id = `${id}-hint`;
    help.textContent = hint;
    row.append(input, text, help);
    this.#checkboxes[key] = { input, inverted };
    return row;
  }
}
