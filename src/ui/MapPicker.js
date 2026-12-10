import { MapCatalog } from '../core/maps/MapCatalog.js';
import { STRINGS } from '../i18n/strings.js';

/**
 * "Mapas prontos" buttons in the "Mapas" tab of the pause menu: one per preset, in catalog
 * order. Clicking loads the map right away (the paused state is untouched);
 * aria-pressed follows snapshot.map, so it is also right when the map changes
 * by other means.
 */
export class MapPicker {
  #buttons = new Map();
  #current;

  /**
   * @param {import('../core/Game.js').Game} game
   * @param {HTMLElement} container
   */
  constructor(game, container) {
    const t = STRINGS.mapPicker;
    const hint = document.createElement('p');
    hint.className = 'settings__hint';
    hint.textContent = t.hint;
    const list = document.createElement('div');
    list.className = 'map-picker';
    list.setAttribute('role', 'group');
    list.setAttribute('aria-label', t.sectionTitle);
    for (const id of MapCatalog.ids()) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'map-picker__button';
      button.dataset.map = id;
      button.textContent = STRINGS.maps[id] ?? id;
      button.setAttribute('aria-pressed', 'false');
      if (MapCatalog.freshSeedOnLoad(id)) button.title = t.freshHint;
      button.addEventListener('click', () => game.loadMap(id));
      this.#buttons.set(id, button);
      list.append(button);
    }
    container.append(hint, list);
  }

  /** @param {{map: string|null}} snapshot */
  update({ map }) {
    if (map === this.#current) return;
    this.#current = map;
    for (const [id, button] of this.#buttons) button.setAttribute('aria-pressed', String(id === map));
  }
}
