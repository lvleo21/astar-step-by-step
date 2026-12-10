/**
 * Terrain catalog. Each cell of the Grid stores one of these ids.
 * `cost` is what it costs to ENTER a cell of that terrain; Infinity blocks.
 * `key` names the palette colour and the PT-BR label in the strings module.
 */
export const Terrain = Object.freeze({
  GRASS: 0,
  WALL: 1,
});

const INFO = Object.freeze({
  [Terrain.GRASS]: Object.freeze({ cost: 1, key: 'grass' }),
  [Terrain.WALL]: Object.freeze({ cost: Infinity, key: 'wall' }),
});

export const TerrainCatalog = Object.freeze({
  /** @param {number} terrain */
  info(terrain) {
    const info = INFO[terrain];
    if (!info) throw new RangeError(`Unknown terrain id: ${terrain}`);
    return info;
  },

  cost(terrain) {
    return this.info(terrain).cost;
  },

  isWalkable(terrain) {
    return Number.isFinite(this.cost(terrain));
  },

  /** @returns {number[]} every terrain id */
  ids() {
    return Object.values(Terrain);
  },
});
