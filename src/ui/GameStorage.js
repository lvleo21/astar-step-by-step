/**
 * localStorage adapter for what survives a page reload: the settings, the
 * Game's exported state and the narrator panel's collapsed state, as one JSON
 * entry under a versioned key. Storage may be missing or throw (private
 * modes, quota, blocked cookies) and saved data may be corrupt or from
 * another version: every failure reads as "nothing saved" and saving just
 * gives up. The Game validates the state itself (invalid values are ignored).
 */
export class GameStorage {
  static VERSION = 1;
  static KEY = `astar-step-by-step:v${GameStorage.VERSION}`;

  #store;

  /** @param {Storage|null} [store] defaults to window.localStorage when reachable */
  constructor(store = GameStorage.#localStorage()) {
    this.#store = store;
  }

  /**
   * @returns {{settings: Record<string, unknown>, game: unknown, narratorCollapsed: boolean|null}|null}
   *   null when nothing usable was saved
   */
  load() {
    let data;
    try {
      const raw = this.#store?.getItem(GameStorage.KEY);
      if (!raw) return null;
      data = JSON.parse(raw);
    } catch {
      return null;
    }
    if (!GameStorage.#isObject(data) || data.version !== GameStorage.VERSION) return null;
    return {
      settings: GameStorage.#isObject(data.settings) ? data.settings : {},
      game: data.game ?? null,
      narratorCollapsed: typeof data.narratorCollapsed === 'boolean' ? data.narratorCollapsed : null,
    };
  }

  /**
   * @param {{settings: object, game: object, narratorCollapsed: boolean}} data
   * @returns {boolean} whether it was written
   */
  save({ settings, game, narratorCollapsed }) {
    try {
      if (!this.#store) return false;
      this.#store.setItem(GameStorage.KEY, JSON.stringify({ version: GameStorage.VERSION, settings, game, narratorCollapsed }));
      return true;
    } catch {
      return false;
    }
  }

  static #localStorage() {
    try {
      return window.localStorage;
    } catch {
      return null;
    }
  }

  static #isObject(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }
}
