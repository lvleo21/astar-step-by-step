/**
 * Fits a grid to the viewport: how many columns and rows of roughly
 * `targetCell` pixels fill the screen. Cells are stretched slightly so the
 * field covers the whole screen with no empty margins.
 */
export class GridLayout {
  static DEFAULT_CELL = 40;
  static MIN_COLS = 8;
  static MIN_ROWS = 6;

  /**
   * @param {number} width viewport width in CSS pixels
   * @param {number} height viewport height in CSS pixels
   * @param {number} [targetCell]
   * @returns {{cols: number, rows: number}}
   */
  static fit(width, height, targetCell = GridLayout.DEFAULT_CELL) {
    return {
      cols: Math.max(GridLayout.MIN_COLS, Math.round(width / targetCell)),
      rows: Math.max(GridLayout.MIN_ROWS, Math.round(height / targetCell)),
    };
  }

  /**
   * Pixel geometry of a grid drawn over a width × height area.
   * @returns {{cellW: number, cellH: number, cols: number, rows: number}}
   */
  static geometry(width, height, cols, rows) {
    return { cellW: width / cols, cellH: height / rows, cols, rows };
  }

  /**
   * Cell index under a point (CSS pixels relative to the field), or -1.
   */
  static cellAt(px, py, geometry) {
    const x = Math.floor(px / geometry.cellW);
    const y = Math.floor(py / geometry.cellH);
    if (x < 0 || y < 0 || x >= geometry.cols || y >= geometry.rows) return -1;
    return y * geometry.cols + x;
  }
}
