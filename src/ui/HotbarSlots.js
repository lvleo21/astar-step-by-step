import { PaintTool } from '../core/PaintTool.js';
import { Tool } from '../core/Tool.js';
import { STRINGS } from '../i18n/strings.js';

/**
 * @typedef {object} HotbarSlot
 * @property {string} id unique id, also the swatch modifier (hotbar__swatch--<id>)
 * @property {string} group slots of the same group sit together; a divider separates groups
 * @property {string|null} code KeyboardEvent.code of the shortcut, or null
 * @property {string|null} keyLabel shortcut as shown on the slot
 * @property {(settings: object) => string} label PT-BR label for the current settings
 * @property {(settings: object) => boolean} selected whether the slot is highlighted
 * @property {(settings: object) => string} [variant] extra swatch modifier (hotbar__swatch--<variant>)
 * @property {(game: import('../core/Game.js').Game) => void} activate
 * @property {{code: string, ctrl?: boolean, shift?: boolean, repeat?: boolean}[]} [shortcuts] extra key combos
 * @property {(snapshot: object) => boolean} [enabled] whether the button can be used (default: always)
 */

/**
 * The creative-mode hotbar contents, in order. Add an entry here to add a
 * slot (e.g. magnifier, move flag, undo, redo): the Hotbar builds buttons
 * and keyboard shortcuts from this list.
 */
export class HotbarSlots {
  /** @returns {HotbarSlot[]} */
  static defaults() {
    const t = STRINGS.creative;
    const tools = Tool.IDS.map((tool, i) => ({
      id: tool,
      group: 'tools',
      code: `Digit${i + 1}`,
      keyLabel: String(i + 1),
      label: () => t.tools[tool],
      selected: (settings) => settings.tool === tool,
      activate: (game) => game.setSetting('tool', tool),
    }));
    return [
      ...tools,
      {
        id: 'brush',
        group: 'brush',
        code: 'KeyB',
        keyLabel: 'B',
        label: (settings) => t.brush({ size: settings.brushSize }),
        selected: () => false,
        variant: (settings) => `brush${settings.brushSize}`,
        activate: (game) => {
          const sizes = PaintTool.BRUSH_SIZES;
          const next = sizes[(sizes.indexOf(game.getSetting('brushSize')) + 1) % sizes.length];
          game.setSetting('brushSize', next);
        },
      },
      {
        id: 'undo',
        group: 'actions',
        code: null,
        keyLabel: 'Ctrl+Z',
        shortcuts: [{ code: 'KeyZ', ctrl: true, repeat: true }],
        label: () => t.undo,
        selected: () => false,
        enabled: (snapshot) => snapshot.canUndo,
        activate: (game) => game.undo(),
      },
      {
        id: 'redo',
        group: 'actions',
        code: null,
        keyLabel: 'Ctrl+Y',
        shortcuts: [
          { code: 'KeyY', ctrl: true, repeat: true },
          { code: 'KeyZ', ctrl: true, shift: true, repeat: true },
        ],
        label: () => t.redo,
        selected: () => false,
        enabled: (snapshot) => snapshot.canRedo,
        activate: (game) => game.redo(),
      },
      {
        id: 'clear',
        group: 'actions',
        code: null,
        keyLabel: null,
        label: () => t.clear,
        selected: () => false,
        activate: (game) => game.clearMap(),
      },
    ];
  }
}
