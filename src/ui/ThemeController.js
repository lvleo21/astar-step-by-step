/**
 * Applies the theme setting to the page: data-theme="light" | "dark" on
 * <html> forces a colour scheme (css/main.css switches every light-dark()
 * colour through color-scheme), and "system" removes the attribute so the
 * page follows prefers-color-scheme. The canvas Palette caches colours, so it
 * is refreshed whenever the effective theme may have changed: on a theme
 * setting change and when the system scheme flips.
 */
export class ThemeController {
  static SYSTEM_DARK_QUERY = '(prefers-color-scheme: dark)';

  #game;
  #palette;
  #root;
  #media;
  #onSystemChange = () => this.#palette.refresh();

  /**
   * @param {import('../core/Game.js').Game} game
   * @param {import('./Palette.js').Palette} palette
   * @param {{root?: HTMLElement, media?: MediaQueryList}} [options]
   */
  constructor(game, palette, { root = document.documentElement, media = window.matchMedia(ThemeController.SYSTEM_DARK_QUERY) } = {}) {
    this.#game = game;
    this.#palette = palette;
    this.#root = root;
    this.#media = media;
  }

  attach() {
    this.apply(this.#game.getSetting('theme'));
    this.#game.on('settingsChanged', ({ key, value }) => {
      if (key === 'theme') this.apply(value);
    });
    this.#media.addEventListener('change', this.#onSystemChange);
    return this;
  }

  /** @param {'system'|'light'|'dark'} theme */
  apply(theme) {
    if (theme === 'light' || theme === 'dark') this.#root.dataset.theme = theme;
    else delete this.#root.dataset.theme;
    this.#palette.refresh();
  }

  /** The scheme in use now: the forced one, or the system's. */
  get effective() {
    const forced = this.#root.dataset.theme;
    if (forced) return forced;
    // A fresh query: reading `matches` on the listened list can swallow its next change event in Chrome.
    return window.matchMedia(ThemeController.SYSTEM_DARK_QUERY).matches ? 'dark' : 'light';
  }
}
