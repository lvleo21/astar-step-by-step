/**
 * @typedef {object} MapEdit one undoable action on the map
 * @property {Map<number, {before: number, after: number}>} cells terrain of each changed cell before and after
 * @property {{before: number, after: number}|null} flag flag cell before and after, or null when it did not move
 */

/**
 * Undo / redo stacks of map edits. One entry is one player action (a whole
 * brush stroke, a clear map, a flag move). The oldest entries are dropped
 * past `limit`. History only stores edits; the Game applies them.
 */
export class History {
  static DEFAULT_LIMIT = 100;

  /** @type {MapEdit[]} */
  #undo = [];
  /** @type {MapEdit[]} */
  #redo = [];
  #limit;
  /** Whether entries were dropped since the last clear (the undo stack no longer reaches the loaded map). */
  #truncated = false;

  constructor({ limit = History.DEFAULT_LIMIT } = {}) {
    this.#limit = limit;
  }

  get canUndo() {
    return this.#undo.length > 0;
  }

  get canRedo() {
    return this.#redo.length > 0;
  }

  /** Whether undoing everything would give back the map as it was loaded. */
  get atOrigin() {
    return this.#undo.length === 0 && !this.#truncated;
  }

  /** Record a new action: it can be undone, and anything undone before can no longer be redone. */
  record(edit) {
    this.#undo.push(edit);
    this.#redo.length = 0;
    if (this.#undo.length > this.#limit) {
      this.#undo.shift();
      this.#truncated = true;
    }
  }

  /** @returns {MapEdit|null} the action to revert, now redoable */
  undo() {
    const edit = this.#undo.pop();
    if (!edit) return null;
    this.#redo.push(edit);
    return edit;
  }

  /** @returns {MapEdit|null} the action to apply again, now undoable */
  redo() {
    const edit = this.#redo.pop();
    if (!edit) return null;
    this.#undo.push(edit);
    return edit;
  }

  clear() {
    this.#undo.length = 0;
    this.#redo.length = 0;
    this.#truncated = false;
  }
}
