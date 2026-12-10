import { CELL_SIZES } from '../core/Settings.js';
import { STRINGS } from '../i18n/strings.js';
import { SegmentedControl } from './SegmentedControl.js';

/**
 * "Tamanho da casa" control for the "Jogo" section: picks the cellSize
 * setting (the ResizeController refits the grid when it changes) and follows
 * changes made elsewhere.
 */
export class CellSizeControl {
  #control;

  /** @param {import('../core/Game.js').Game} game */
  constructor(game) {
    const t = STRINGS.resize;
    this.#control = new SegmentedControl({
      id: 'setting-cell-size',
      label: t.cellSize,
      options: CELL_SIZES.map((size) => ({ value: size, label: t.cellSizes[size] })),
      value: game.getSetting('cellSize'),
      onChange: (size) => game.setSetting('cellSize', size),
    });
    const hint = document.createElement('p');
    hint.className = 'field-row__hint';
    hint.textContent = t.cellSizeHint;
    this.#control.element.append(hint);
    game.on('settingsChanged', ({ key, value }) => {
      if (key === 'cellSize') this.#control.setValue(value);
    });
  }

  get element() {
    return this.#control.element;
  }
}
