/**
 * Grid cells crossed by a straight line between two cells, 4-connected (each
 * cell shares an edge with the next), so a fast pointer drag paints an
 * unbroken line that even diagonal movement cannot slip through.
 */
export class CellLine {
  /**
   * @param {number} cols grid width
   * @param {number} from start cell
   * @param {number} to end cell
   * @returns {number[]} cells from `from` to `to`, both included
   */
  static between(cols, from, to) {
    let x = from % cols;
    let y = Math.floor(from / cols);
    const dx = Math.abs((to % cols) - x);
    const dy = Math.abs(Math.floor(to / cols) - y);
    const sx = Math.sign((to % cols) - x);
    const sy = Math.sign(Math.floor(to / cols) - y);
    const cells = [from];
    for (let ix = 0, iy = 0; ix < dx || iy < dy; ) {
      // Step along the axis whose next cell boundary the line crosses first.
      if ((0.5 + ix) * dy < (0.5 + iy) * dx) {
        x += sx;
        ix++;
      } else {
        y += sy;
        iy++;
      }
      cells.push(y * cols + x);
    }
    return cells;
  }
}
