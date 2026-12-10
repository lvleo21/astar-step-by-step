import { STRINGS } from '../i18n/strings.js';

/**
 * "Som" section of the settings panel: effects volume, background music
 * on/off and music volume. Every change goes through Game.setSetting (the
 * audio adapter follows the settings), and the controls follow
 * settingsChanged so they also reflect changes made elsewhere.
 */
export class SoundSection {
  /** Slider resolution: volumes are shown and set in steps of 5%. */
  static STEP_PERCENT = 5;

  #game;
  #sliders = {};
  #music;

  /**
   * @param {import('../core/Game.js').Game} game
   * @param {HTMLElement} container section content from SettingsPanel.addSection
   * @param {{onEffectsPreview?: () => void}} [options] called when the player lets go of the
   *   effects slider, to play a sample at the new volume
   */
  constructor(game, container, { onEffectsPreview = () => {} } = {}) {
    this.#game = game;
    const t = STRINGS.sound;
    const hint = document.createElement('p');
    hint.className = 'settings__hint';
    hint.textContent = t.hint;
    const effects = this.#slider('sfxVolume', t.sfxVolume, onEffectsPreview);
    const music = this.#checkbox('musicEnabled', t.music, t.musicHint);
    const musicVolume = this.#slider('musicVolume', t.musicVolume);
    container.append(hint, effects, music, musicVolume);
    game.on('settingsChanged', ({ key }) => this.#sync(key));
  }

  #sync(key) {
    const value = this.#game.getSetting(key);
    if (key === 'musicEnabled') this.#music.checked = value;
    else if (this.#sliders[key]) this.#showVolume(key, value);
  }

  #showVolume(key, value) {
    const { input, output } = this.#sliders[key];
    const percent = Math.round(value * 100);
    const text = STRINGS.sound.percent({ value: percent });
    if (Number(input.value) !== percent) input.value = String(percent);
    input.setAttribute('aria-valuetext', text);
    output.textContent = text;
  }

  #slider(key, label, onRelease) {
    const id = `setting-${key}`;
    const row = document.createElement('div');
    row.className = 'range-row';
    const text = document.createElement('label');
    text.className = 'range-row__label';
    text.htmlFor = id;
    text.textContent = label;
    const output = document.createElement('output');
    output.className = 'range-row__value';
    output.htmlFor = id;
    const input = document.createElement('input');
    input.type = 'range';
    input.id = id;
    input.className = 'range-row__input';
    input.min = '0';
    input.max = '100';
    input.step = String(SoundSection.STEP_PERCENT);
    input.addEventListener('input', () => this.#game.setSetting(key, Number(input.value) / 100));
    if (onRelease) input.addEventListener('change', () => onRelease());
    row.append(text, output, input);
    this.#sliders[key] = { input, output };
    this.#showVolume(key, this.#game.getSetting(key));
    return row;
  }

  #checkbox(key, label, hint) {
    const id = `setting-${key}`;
    const row = document.createElement('div');
    row.className = 'check-row';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.id = id;
    input.className = 'check-row__input';
    input.checked = this.#game.getSetting(key);
    input.setAttribute('aria-describedby', `${id}-hint`);
    input.addEventListener('change', () => this.#game.setSetting(key, input.checked));
    const text = document.createElement('label');
    text.className = 'check-row__label';
    text.htmlFor = id;
    text.textContent = label;
    const help = document.createElement('p');
    help.className = 'check-row__hint';
    help.id = `${id}-hint`;
    help.textContent = hint;
    row.append(input, text, help);
    this.#music = input;
    return row;
  }
}
