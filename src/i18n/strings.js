/**
 * Every PT-BR text shown to the player lives here. Code identifiers stay in
 * English; adapters look texts up by key.
 */
export const STRINGS = Object.freeze({
  title: 'A* passo a passo',
  canvasLabel: 'Mapa do jogo: use WASD ou as setas para mover o explorador até a bandeira.',
  terrain: Object.freeze({
    grass: 'grama',
    wall: 'parede',
    mud: 'lama',
    sand: 'areia',
    water: 'água',
    road: 'estrada',
  }),
  maps: Object.freeze({
    u: 'Muro em U',
    empty: 'Vazio',
    swamp: 'Pântano',
  }),
  strategies: Object.freeze({
    astar: 'A*',
    dijkstra: 'Dijkstra',
    greedy: 'Gulosa',
  }),
  /** Creative mode hotbar (C shows and hides it). */
  creative: Object.freeze({
    hotbar: 'Ferramentas do modo criativo',
    tools: Object.freeze({
      wall: 'Parede',
      mud: 'Lama',
      sand: 'Areia',
      water: 'Água',
      road: 'Estrada',
      eraser: 'Borracha',
    }),
    brush: ({ size }) => `Pincel ${size}×${size}`,
    clear: 'Limpar mapa',
    shortcut: ({ key }) => `atalho: ${key}`,
  }),
  /**
   * Narrator panel and messages. Message templates take already formatted
   * values (numbers with a decimal comma, terrain names in PT-BR).
   */
  narrator: Object.freeze({
    title: 'Narrador',
    collapse: 'Recolher narrador',
    expand: 'Expandir narrador',
    counters: Object.freeze({
      open: 'na fila',
      visited: 'visitadas',
      cost: 'custo da rota',
    }),
    noCost: '—',
    intro:
      'Leve o explorador azul até a bandeira âmbar com WASD ou as setas. A linha coral é a melhor rota, recalculada a cada passo; ' +
      'a onda mostra a ordem em que a busca examinou as casas: borda âmbar = na fila, escurecida = visitada.',
    terrainSlow: ({ name, cost, base }) =>
      `Você entrou na ${name}: atravessar cada casa custa ${cost} (a grama custa ${base}). ` +
      `Por isso você ficou mais lento, e a rota evita ${name} sempre que contornar sai mais barato.`,
    terrainFast: ({ name, cost, base }) =>
      `Você entrou na ${name}: cada casa custa só ${cost} (a grama custa ${base}). ` +
      `Por isso você andou mais rápido, e a rota prefere ${name} mesmo que dê uma volta.`,
    terrainBase: ({ name, cost }) => `De volta à ${name}: cada casa custa ${cost}, o passo normal.`,
    routeMoved: ({ cost }) =>
      `Você saiu da rota antiga, então a busca recalculou a partir da casa onde você está. Nova rota: custo ${cost}.`,
    routeSettings: ({ cost }) => `As configurações da busca mudaram e a rota foi recalculada. Nova rota: custo ${cost}.`,
    routeMap: ({ cost }) => `O mapa mudou e a rota foi recalculada. Nova rota: custo ${cost}.`,
    routeWas: ({ cost }) => ` Antes custava ${cost}.`,
    routeOpened: ({ cost }) => `Caminho aberto! A busca voltou a encontrar uma rota até a bandeira, com custo ${cost}.`,
    noPath:
      'Não existe caminho até a bandeira: a busca examinou todas as casas alcançáveis e nenhuma chega lá. ' +
      'Você ainda pode andar livremente.',
  }),
});
