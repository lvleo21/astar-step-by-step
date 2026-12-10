/**
 * Translates WASD / arrow keys into Game direction commands. Holding is
 * handled by the core, so OS key-repeat events are ignored. Other modules
 * can register extra shortcuts with bind().
 */
export class KeyboardInput {
  static DIRECTION_KEYS = Object.freeze({
    KeyW: 'up',
    ArrowUp: 'up',
    KeyS: 'down',
    ArrowDown: 'down',
    KeyA: 'left',
    ArrowLeft: 'left',
    KeyD: 'right',
    ArrowRight: 'right',
  });

  #game;
  #target;
  #shortcuts = new Map();
  #onKeyDown = (e) => this.#handleDown(e);
  #onKeyUp = (e) => this.#handleUp(e);
  #onBlur = () => this.#game.releaseAllDirections();

  /**
   * @param {import('../core/Game.js').Game} game
   * @param {Window} [target]
   */
  constructor(game, target = window) {
    this.#game = game;
    this.#target = target;
  }

  attach() {
    this.#target.addEventListener('keydown', this.#onKeyDown);
    this.#target.addEventListener('keyup', this.#onKeyUp);
    this.#target.addEventListener('blur', this.#onBlur);
    return this;
  }

  detach() {
    this.#target.removeEventListener('keydown', this.#onKeyDown);
    this.#target.removeEventListener('keyup', this.#onKeyUp);
    this.#target.removeEventListener('blur', this.#onBlur);
  }

  /**
   * Register a shortcut. The handler runs on keydown (not on repeats unless
   * `repeat` is true) and the default browser action is prevented.
   * @param {string} code KeyboardEvent.code, e.g. 'KeyP' or 'Escape'
   * @param {(event: KeyboardEvent) => void} handler
   * @param {{ctrl?: boolean, shift?: boolean, repeat?: boolean}} [options] a `shift` binding wins over
   *   the plain one while Shift is held; without one, Shift is ignored
   */
  bind(code, handler, { ctrl = false, shift = false, repeat = false } = {}) {
    this.#shortcuts.set(KeyboardInput.#shortcutId(code, ctrl, shift), { handler, repeat });
    return this;
  }

  static #shortcutId(code, ctrl, shift = false) {
    return `${ctrl ? 'ctrl+' : ''}${shift ? 'shift+' : ''}${code}`;
  }

  static #isTyping(target) {
    return target instanceof Element && Boolean(target.closest('input, select, textarea, [contenteditable="true"]'));
  }

  #handleDown(event) {
    if (KeyboardInput.#isTyping(event.target)) return;
    const ctrl = event.ctrlKey || event.metaKey;
    const shortcut =
      (event.shiftKey && this.#shortcuts.get(KeyboardInput.#shortcutId(event.code, ctrl, true))) ||
      this.#shortcuts.get(KeyboardInput.#shortcutId(event.code, ctrl));
    if (shortcut) {
      event.preventDefault();
      if (!event.repeat || shortcut.repeat) shortcut.handler(event);
      return;
    }
    const direction = KeyboardInput.DIRECTION_KEYS[event.code];
    if (!direction || ctrl || event.altKey) return;
    event.preventDefault();
    if (!event.repeat) this.#game.pressDirection(direction);
  }

  #handleUp(event) {
    const direction = KeyboardInput.DIRECTION_KEYS[event.code];
    if (direction) this.#game.releaseDirection(direction);
  }
}
