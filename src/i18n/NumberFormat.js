/**
 * Formats numbers shown to the player the PT-BR way (decimal comma, at most
 * one decimal: 0,5 · 4,8 · 12).
 */
export class NumberFormat {
  static #decimal = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });

  /** @param {number} value */
  static decimal(value) {
    return NumberFormat.#decimal.format(value);
  }
}
