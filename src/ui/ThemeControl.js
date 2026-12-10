import { THEMES } from '../core/Settings.js';
import { STRINGS } from '../i18n/strings.js';
import { SegmentedControl } from './SegmentedControl.js';

/**
 * "Tema" control for the "Jogo" section: picks the theme setting (system,
 * light or dark; the ThemeController applies it) and follows changes made
 * elsewhere (e.g. restored settings).
 */
export class ThemeControl {
  #control;

  /** @param {import('../core/Game.js').Game} game */
  constructor(game) {
    const t = STRINGS.gameSection;
    this.#control = new SegmentedControl({
      id: 'setting-theme',
      label: t.theme,
      options: THEMES.map((theme) => ({ value: theme, label: t.themes[theme] })),
      value: game.getSetting('theme'),
      onChange: (theme) => game.setSetting('theme', theme),
    });
    const hint = document.createElement('p');
    hint.className = 'field-row__hint';
    hint.textContent = t.themeHint;
    this.#control.element.append(hint);
    game.on('settingsChanged', ({ key, value }) => {
      if (key === 'theme') this.#control.setValue(value);
    });
  }

  get element() {
    return this.#control.element;
  }
}
