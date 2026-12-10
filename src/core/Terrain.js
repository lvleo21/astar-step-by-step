/**
 * Terrain catalog. Each cell of the Grid stores one of these ids.
 * `cost` is what it costs to ENTER a cell of that terrain; Infinity blocks.
 * `key` names the palette colour and the PT-BR label in the strings module.
 */
export const Terrain = Object.freeze({
  GRASS: 0,
  WALL: 1,
  MUD: 2,
  SAND: 3,
  WATER: 4,
  ROAD: 5,
});

const INFO = Object.freeze({
  [Terrain.GRASS]: Object.freeze({ cost: 1, key: 'grass' }),
  [Terrain.WALL]: Object.freeze({ cost: Infinity, key: 'wall' }),
  [Terrain.MUD]: Object.freeze({ cost: 5, key: 'mud' }),
  [Terrain.SAND]: Object.freeze({ cost: 2, key: 'sand' }),
  [Terrain.WATER]: Object.freeze({ cost: 3, key: 'water' }),
  [Terrain.ROAD]: Object.freeze({ cost: 0.5, key: 'road' }),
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
