/**
 * Square brush footprint: the cells a brush of `size` covers around a cell,
 * clipped to the grid.
 */
export class Brush {
  /**
   * @param {{cols: number, rows: number}} grid
   * @param {number} cell centre cell
   * @param {number} size brush width in cells (odd)
   * @returns {number[]} covered cells, row by row
   */
  static footprint(grid, cell, size) {
    const { cols, rows } = grid;
    if (!(cell >= 0 && cell < cols * rows)) return [];
    const cx = cell % cols;
    const cy = Math.floor(cell / cols);
    const reach = Math.floor(size / 2);
    const cells = [];
    for (let y = Math.max(0, cy - reach); y <= Math.min(rows - 1, cy + reach); y++) {
      for (let x = Math.max(0, cx - reach); x <= Math.min(cols - 1, cx + reach); x++) cells.push(y * cols + x);
    }
    return cells;
  }
}
