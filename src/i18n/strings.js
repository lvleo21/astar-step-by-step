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
  }),
  maps: Object.freeze({
    u: 'Muro em U',
    empty: 'Vazio',
  }),
  strategies: Object.freeze({
    astar: 'A*',
    dijkstra: 'Dijkstra',
    greedy: 'Gulosa',
  }),
});
