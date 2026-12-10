/**
 * Wires pausing to the player's controls:
 * - opening the settings panel pauses and closing it resumes, unless the
 *   player had already paused before opening it (then it stays paused);
 * - Esc closes the panel when it is open, otherwise toggles the pause;
 * - P toggles the pause without opening the panel;
 * - → steps the search while paused (holding it repeats) and walks right
 *   otherwise.
 */
export class PauseController {
  #game;
  #panel;
  #keyboard;
  #pausedByPanel = false;

  /**
   * @param {import('../core/Game.js').Game} game
   * @param {import('./SettingsPanel.js').SettingsPanel} panel
   * @param {import('./KeyboardInput.js').KeyboardInput} keyboard
   */
  constructor(game, panel, keyboard) {
    this.#game = game;
    this.#panel = panel;
    this.#keyboard = keyboard;
  }

  attach() {
    this.#panel.onToggle((open) => (open ? this.#onPanelOpened() : this.#onPanelClosed()));
    this.#keyboard
      .bind('Escape', () => (this.#panel.isOpen ? this.#panel.close() : this.#game.togglePause()))
      .bind('KeyP', () => this.#game.togglePause())
      .bind('ArrowRight', (event) => this.#onArrowRight(event), { repeat: true });
    return this;
  }

  #onPanelOpened() {
    this.#pausedByPanel = this.#game.pause();
  }

  #onPanelClosed() {
    if (this.#pausedByPanel) this.#game.resume();
    this.#pausedByPanel = false;
  }

  /** The binding replaces KeyboardInput's own → handling, so walk right here when running. */
  #onArrowRight(event) {
    if (this.#game.paused) this.#game.stepSearch();
    else if (!event.repeat && !event.altKey) this.#game.pressDirection('right');
  }
}
