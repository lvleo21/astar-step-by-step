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
  /** Gear button and settings drawer (other tickets add their own sections). */
  settings: Object.freeze({
    title: 'Configurações',
    open: 'Abrir configurações (pausa o jogo)',
    close: 'Fechar configurações',
  }),
  /**
   * Pause and step-by-step mode: HUD, panel section, canvas label and the
   * narration of each step. Templates take already formatted values.
   */
  stepMode: Object.freeze({
    badge: 'Pausado',
    step: 'Passo',
    stepLabel: 'Avançar a busca uma casa (tecla →)',
    resume: 'Continuar',
    resumeLabel: 'Continuar o jogo (Esc ou P)',
    sectionTitle: 'Passo a passo',
    sectionHint:
      'Com o jogo pausado, cada Passo examina uma casa da busca, como no artigo. ' +
      'Atalhos: → avança um passo; Esc ou P pausa e continua.',
    progress: ({ index, total }) => `passo ${index} de ${total}`,
    hLabel: ({ h }) => `h = ${h}`,
    paused:
      'Jogo pausado: o explorador e a onda congelaram. Aperte Passo (ou a tecla →) para ver a busca examinar uma casa por vez; ' +
      'Esc ou P continua o jogo.',
    resumed: 'Jogo retomado: a onda segue de onde parou.',
    stepHeader: ({ index, total, x, y }) => `Passo ${index} de ${total}: a busca examinou a casa (${x}, ${y})`,
    reasonStart: ', onde está o explorador: toda busca começa por ela.',
    reasons: Object.freeze({
      astar: ', porque ela tinha o menor f = g + h da fila.',
      dijkstra: ', porque ela tinha o menor g (custo até aqui) da fila; o Dijkstra ignora o palpite h.',
      greedy: ', porque ela tinha o menor h (palpite até a bandeira) da fila; a gulosa ignora o g.',
    }),
    sum: ({ g, h, f }) => ` g + h = f: ${g} + ${h} = ${f}.`,
    added: ({ count }) =>
      count === 0
        ? ' Nenhum vizinho novo entrou na fila.'
        : count === 1
          ? ' 1 vizinho novo entrou na fila.'
          : ` ${count} vizinhos novos entraram na fila.`,
    updated: ({ count }) =>
      count === 1
        ? ' 1 vizinho que já estava na fila ganhou um g menor.'
        : ` ${count} vizinhos que já estavam na fila ganharam um g menor.`,
    goal: ' É a bandeira: a busca termina aqui e a rota fica pronta.',
    exhausted: ' A fila esvaziou: não existe caminho até a bandeira.',
  }),
  /** "Jogo" section of the settings panel. */
  gameSection: Object.freeze({
    title: 'Jogo',
    creative: 'Modo criativo',
    creativeHint: 'Mostra a barra de ferramentas para pintar terrenos no mapa (tecla C).',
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
      magnifier: 'Lupa',
      flag: 'Mover bandeira',
    }),
    brush: ({ size }) => `Pincel ${size}×${size}`,
    clear: 'Limpar mapa',
    undo: 'Desfazer',
    redo: 'Refazer',
    shortcut: ({ key }) => `atalho: ${key}`,
  }),
  /** Magnifier narration (creative mode). Templates take already formatted values; x and y count from 1. */
  magnifier: Object.freeze({
    wall: ({ x, y }) => `Lupa na casa (${x}, ${y}): parede, bloqueada. Nenhuma busca entra nela, então ela não tem g nem f.`,
    unreached: ({ x, y, name, h }) =>
      `Lupa na casa (${x}, ${y}), ${name}: ainda não alcançada pela busca atual, então ainda não tem g nem f. ` +
      `Só o palpite até a bandeira é conhecido: h = ${h}.`,
    reached: ({ x, y, name, g, h, f }) =>
      `Lupa na casa (${x}, ${y}), ${name}: g + h = f: ${g} + ${h} = ${f}. ` +
      'O g é o custo do explorador até aqui; o h, o palpite daqui até a bandeira.',
    examined: ' A busca já examinou esta casa.',
    queued: ' Ela está na fila, esperando a vez de ser examinada.',
    label: ({ g, h, f }) => `g ${g} + h ${h} = f ${f}`,
    labelUnreached: ({ h }) => `h = ${h}`,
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
    flagCaptured: ({ count }) =>
      `Bandeira capturada! Você já pegou ${count} ${count === 1 ? 'bandeira' : 'bandeiras'}. ` +
      'Ela reapareceu num ponto distante, de preferência atrás de obstáculos ou terrenos caros. ',
    flagRoute: ({ cost }) => `A busca já calculou a nova rota até ela: custo ${cost}.`,
    flagsCaptured: 'Bandeiras capturadas',
  }),
});
