/**
 * Reads the game colours from CSS custom properties (--grass, --wall...) so
 * the canvas follows the light/dark theme defined in the stylesheet.
 * Any `--<key>` defined in the stylesheet can be read with get(key); values
 * are cached until refresh() (call it after a theme change).
 */
export class Palette {
  #cache = new Map();
  #probe = null;

  /** @param {HTMLElement} [root] element the colour probe is attached to */
  constructor(root = document.body) {
    this.root = root;
  }

  refresh() {
    this.#cache.clear();
  }

  /** @param {string} key custom property name without the leading -- */
  get(key) {
    if (!this.#cache.has(key)) this.#cache.set(key, this.#read(key));
    return this.#cache.get(key);
  }

  #read(key) {
    if (!this.#probe) {
      this.#probe = document.createElement('span');
      this.#probe.style.display = 'none';
      this.#probe.setAttribute('aria-hidden', 'true');
      this.root.appendChild(this.#probe);
    }
    this.#probe.style.color = '';
    this.#probe.style.color = `var(--${key})`;
    return getComputedStyle(this.#probe).color;
  }
}
