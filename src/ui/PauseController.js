import { Screen } from '../core/Screen.js';

/**
 * Keyboard shortcuts for screens and pausing (the rules live in Game):
 * - Esc goes back when a screen is open, otherwise opens the pause menu
 *   (also from a light pause);
 * - P toggles the light pause, only when no screen is open;
 * - → steps the search while paused (holding it repeats) and walks right
 *   otherwise.
 */
export class PauseController {
  #game;
  #keyboard;

  /**
   * @param {import('../core/Game.js').Game} game
   * @param {import('./KeyboardInput.js').KeyboardInput} keyboard
   */
  constructor(game, keyboard) {
    this.#game = game;
    this.#keyboard = keyboard;
  }

  attach() {
    const game = this.#game;
    this.#keyboard
      .bind('Escape', () => (game.screen ? game.back() : game.openScreen(Screen.MENU)), { onScreens: true })
      .bind('KeyP', () => game.togglePause())
      .bind('ArrowRight', (event) => this.#onArrowRight(event), { repeat: true });
    return this;
  }

  /** The binding replaces KeyboardInput's own → handling, so walk right here when running. */
  #onArrowRight(event) {
    if (this.#game.paused) this.#game.stepSearch();
    else if (!event.repeat && !event.altKey) this.#game.pressDirection('right');
  }
}
