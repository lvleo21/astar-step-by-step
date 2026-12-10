import { PaintTool } from './PaintTool.js';

/**
 * Every creative-mode tool, in hotbar order: the paint tools (PaintTool),
 * then the tools that do not paint: the magnifier (inspects a cell) and
 * the flag mover (drags the flag to another cell).
 */
const OTHER_TOOLS = Object.freeze(['magnifier', 'flag']);

export const Tool = Object.freeze({
  /** Every tool id, in hotbar order. */
  IDS: Object.freeze([...PaintTool.IDS, ...OTHER_TOOLS]),

  has(tool) {
    return PaintTool.has(tool) || OTHER_TOOLS.includes(tool);
  },

  /** Whether `tool` paints terrain (brush strokes). */
  paints(tool) {
    return PaintTool.has(tool);
  },
});
