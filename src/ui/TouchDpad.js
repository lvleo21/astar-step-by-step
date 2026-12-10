import { STRINGS } from '../i18n/strings.js';

/**
 * Virtual D-pad for touch screens, shown only while the primary pointer is
 * coarse. Holding a button is holding that direction on the keyboard:
 * pointerdown presses it and pointerup / pointercancel / lost capture
 * releases it. Each finger is tracked on its own, so two fingers on two
 * buttons hold two directions (a diagonal when the setting is on), and a
 * finger sliding onto another button switches direction.
 *
 * Hidden while the game is paused (presses are ignored then), and lifted
 * above bottom-anchored overlays it would cover (the creative hotbar).
 */
export class TouchDpad {
  static DIRECTIONS = Object.freeze(['up', 'left', 'right', 'down']);
  static GAP_PX = 12;

  #game;
  #root;
  #media;
  #avoid;
  /** @type {Map<string, HTMLButtonElement>} */
  #buttons = new Map();
  /** pointerId → direction it holds */
  #pointers = new Map();
  #coarse = false;
  #lastKey = '';
  #onMediaChange = () => this.#setCoarse(this.#media.matches);
  #onBlur = () => this.releaseAll();
  #listeners = {
    pointerdown: (e) => this.#onDown(e),
    pointermove: (e) => this.#onMove(e),
    pointerup: (e) => this.#onUp(e),
    pointercancel: (e) => this.#onUp(e),
    lostpointercapture: (e) => this.#onUp(e),
    contextmenu: (e) => e.preventDefault(),
    click: (e) => this.#onClick(e),
  };

  /**
   * @param {HTMLElement} container element the pad is appended to
   * @param {import('../core/Game.js').Game} game
   * @param {object} [options]
   * @param {MediaQueryList} [options.media] coarse-pointer query (tests / overrides)
   * @param {HTMLElement[]} [options.avoid] bottom-anchored overlays the pad must stay above
   */
  constructor(container, game, { media = window.matchMedia('(pointer: coarse)'), avoid = [] } = {}) {
    this.#game = game;
    this.#media = media;
    this.#avoid = avoid;
    const t = STRINGS.touch;
    this.#root = document.createElement('div');
    this.#root.className = 'dpad';
    this.#root.setAttribute('role', 'group');
    this.#root.setAttribute('aria-label', t.dpad);
    this.#root.hidden = true;
    for (const direction of TouchDpad.DIRECTIONS) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `dpad__button dpad__button--${direction}`;
      button.dataset.direction = direction;
      button.setAttribute('aria-label', t.directions[direction]);
      button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5 20 17H4z"/></svg>';
      this.#buttons.set(direction, button);
      this.#root.append(button);
    }
    container.append(this.#root);
  }

  /** The pad element. */
  get element() {
    return this.#root;
  }

  /** Whether the pad is on screen. */
  get visible() {
    return !this.#root.hidden;
  }

  attach() {
    for (const [type, listener] of Object.entries(this.#listeners)) this.#root.addEventListener(type, listener);
    this.#media.addEventListener('change', this.#onMediaChange);
    window.addEventListener('blur', this.#onBlur);
    this.#setCoarse(this.#media.matches);
    return this;
  }

  detach() {
    for (const [type, listener] of Object.entries(this.#listeners)) this.#root.removeEventListener(type, listener);
    this.#media.removeEventListener('change', this.#onMediaChange);
    window.removeEventListener('blur', this.#onBlur);
    this.releaseAll();
  }

  /** Release every direction held by a finger on the pad. */
  releaseAll() {
    for (const [pointerId, direction] of [...this.#pointers]) {
      this.#pointers.delete(pointerId);
      this.#releaseIfFree(direction);
      if (this.#root.hasPointerCapture?.(pointerId)) this.#root.releasePointerCapture(pointerId);
    }
  }

  /** Sync with the game every frame: visibility and clearance above the hotbar. */
  update(snapshot) {
    const show = this.#coarse && !snapshot.paused;
    const key = JSON.stringify([show, snapshot.settings.creative, window.innerWidth, window.innerHeight]);
    if (key === this.#lastKey) return;
    this.#lastKey = key;
    if (!show) this.releaseAll();
    this.#root.hidden = !show;
    if (show) this.#layout();
  }

  #setCoarse(coarse) {
    this.#coarse = coarse;
    this.#lastKey = '';
    if (!coarse) {
      this.releaseAll();
      this.#root.hidden = true;
    }
  }

  /** Lift the pad above any visible overlay it would otherwise cover. */
  #layout() {
    this.#root.style.removeProperty('--dpad-lift');
    const pad = this.#root.getBoundingClientRect();
    let lift = 0;
    for (const element of this.#avoid) {
      if (element.hidden) continue;
      const box = element.getBoundingClientRect();
      const overlapsX = box.left < pad.right && box.right > pad.left;
      const overlapsY = box.top < pad.bottom && box.bottom > pad.top;
      if (overlapsX && overlapsY) lift = Math.max(lift, pad.bottom - box.top + TouchDpad.GAP_PX);
    }
    if (lift > 0) this.#root.style.setProperty('--dpad-lift', `${Math.ceil(lift)}px`);
  }

  #buttonAt(x, y) {
    const hit = document.elementFromPoint(x, y)?.closest?.('.dpad__button');
    return hit && this.#root.contains(hit) ? hit : null;
  }

  #onDown(event) {
    const button = event.target.closest?.('.dpad__button');
    if (!button) return;
    event.preventDefault();
    this.#root.setPointerCapture(event.pointerId);
    this.#hold(event.pointerId, button.dataset.direction);
  }

  /** A finger sliding from one button onto another switches direction. */
  #onMove(event) {
    if (!this.#pointers.has(event.pointerId)) return;
    const button = this.#buttonAt(event.clientX, event.clientY);
    if (button && button.dataset.direction !== this.#pointers.get(event.pointerId)) {
      this.#hold(event.pointerId, button.dataset.direction);
    }
  }

  #onUp(event) {
    const direction = this.#pointers.get(event.pointerId);
    if (direction === undefined) return;
    this.#pointers.delete(event.pointerId);
    this.#releaseIfFree(direction);
  }

  /** Clicks without a pointer press (screen readers, keyboard) tap one cell. */
  #onClick(event) {
    const button = event.target.closest?.('.dpad__button');
    if (!button || event.detail !== 0) return;
    this.#game.pressDirection(button.dataset.direction);
    this.#game.releaseDirection(button.dataset.direction);
  }

  #hold(pointerId, direction) {
    const previous = this.#pointers.get(pointerId);
    this.#pointers.set(pointerId, direction);
    if (previous !== undefined) this.#releaseIfFree(previous);
    this.#game.pressDirection(direction);
    this.#buttons.get(direction).classList.add('is-held');
  }

  /** Release a direction unless another finger still holds it. */
  #releaseIfFree(direction) {
    for (const held of this.#pointers.values()) if (held === direction) return;
    this.#game.releaseDirection(direction);
    this.#buttons.get(direction).classList.remove('is-held');
  }
}
