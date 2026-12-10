import { STRINGS } from '../i18n/strings.js';

/**
 * Two always-visible icon buttons in the top-right corner, left of the gear:
 * sound effects on/off (sfxEnabled) and music on/off (musicEnabled). Each is
 * a toggle button (aria-pressed = on) whose icon shows the current state.
 * Clicks go through Game.setSetting and the buttons follow settingsChanged,
 * so they also reflect changes made elsewhere (e.g. the Som section).
 * Volumes are left alone: they stay in the Som section.
 */
export class SoundToggles {
  /** Speaker / note icons (24×24 viewBox), with sound and crossed out. */
  static #ICONS = Object.freeze({
    sfxEnabled: Object.freeze({
      on:
        'M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02z' +
        'M14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z',
      off:
        'M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64' +
        'l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71z' +
        'M4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06' +
        'c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z',
    }),
    musicEnabled: Object.freeze({
      on: 'M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z',
      off:
        'M4.27 3L3 4.27l9 9v.28c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4v-1.73' +
        'L19.73 21 21 19.73 4.27 3zM14 7h4V3h-6v5.18l2 2z',
    }),
  });

  #game;
  #root;
  /** @type {Map<string, {button: HTMLButtonElement, path: SVGPathElement, title: (state: {on: boolean}) => string}>} */
  #toggles = new Map();

  /**
   * @param {import('../core/Game.js').Game} game
   * @param {HTMLElement} container element the buttons are appended to
   * @param {{onEffectsOn?: () => void}} [options] called after the player switches the
   *   effects back on, to play a sample so they hear it worked
   */
  constructor(game, container, { onEffectsOn = () => {} } = {}) {
    this.#game = game;
    const t = STRINGS.soundToggles;
    this.#root = document.createElement('div');
    this.#root.className = 'sound-toggles';
    this.#root.setAttribute('role', 'group');
    this.#root.setAttribute('aria-label', t.group);
    this.#root.append(
      this.#toggle('sfxEnabled', t.sfx, t.sfxTitle, (on) => on && onEffectsOn()),
      this.#toggle('musicEnabled', t.music, t.musicTitle),
    );
    container.append(this.#root);
    game.on('settingsChanged', ({ key }) => this.#sync(key));
  }

  get element() {
    return this.#root;
  }

  #toggle(key, label, title, afterClick = () => {}) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'sound-toggle';
    button.dataset.setting = key;
    button.setAttribute('aria-label', label);
    const path = SoundToggles.#icon(button);
    button.addEventListener('click', () => {
      const on = !this.#game.getSetting(key);
      this.#game.setSetting(key, on);
      afterClick(on);
    });
    this.#toggles.set(key, { button, path, title });
    this.#sync(key);
    return button;
  }

  /** Show the current value of `key` (ignores settings without a button). */
  #sync(key) {
    const toggle = this.#toggles.get(key);
    if (!toggle) return;
    const on = this.#game.getSetting(key);
    toggle.button.setAttribute('aria-pressed', String(on));
    toggle.button.title = toggle.title({ on });
    toggle.path.setAttribute('d', SoundToggles.#ICONS[key][on ? 'on' : 'off']);
  }

  /** Append an empty inline SVG icon to `button` and return its path. */
  static #icon(button) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('fill', 'currentColor');
    svg.append(path);
    button.append(svg);
    return path;
  }
}
