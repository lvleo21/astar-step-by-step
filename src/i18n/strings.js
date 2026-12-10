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
    maze: 'Labirinto',
    city: 'Cidade',
    beach: 'Praia',
    random: 'Aleatório',
  }),
  /** "Mapas" tab of the pause menu (button labels come from maps). */
  mapPicker: Object.freeze({
    sectionTitle: 'Mapas prontos',
    hint: 'Cada mapa mostra uma lição da busca. Trocar de mapa recoloca o explorador e a bandeira.',
    freshHint: 'Gera um mapa novo a cada clique',
  }),
  strategies: Object.freeze({
    astar: 'A*',
    dijkstra: 'Dijkstra',
    greedy: 'Gulosa',
  }),
  /** Gear button in the top-right corner (opens the pause menu). */
  settings: Object.freeze({
    open: 'Abrir o menu (Esc)',
  }),
  /** Pause menu: centred card with the settings tabs and the game buttons. */
  pauseMenu: Object.freeze({
    title: 'Pausado',
    tabsLabel: 'Configurações',
    tabs: Object.freeze({
      search: 'Busca',
      maps: 'Mapas',
      game: 'Jogo',
      sound: 'Som',
    }),
    resume: 'Continuar',
    resumeHint: 'Fechar o menu e voltar ao jogo (Esc)',
    stepMode: 'Passo a passo',
    stepModeHint: 'Pausa leve: o campo fica à vista e o Passo (tecla →) avança a busca uma casa por vez',
  }),
  /** "Busca" tab of the pause menu. */
  searchSettings: Object.freeze({
    algorithm: 'Algoritmo',
    heuristic: 'Heurística (palpite h)',
    heuristics: Object.freeze({
      manhattan: 'Manhattan',
      octile: 'Diagonal (octil)',
      euclidean: 'Linha reta',
    }),
    diagonal: 'Pode andar na diagonal',
    diagonalHint: 'Segure duas direções (ex.: W+D). Cada passo diagonal custa × √2 e não corta canto de parede.',
    adjust: 'Palpite sem ajuste',
    adjustHint:
      'O h deixa de ser multiplicado pelo custo do terreno mais barato (a estrada custa 0,5) e pode exagerar: ' +
      'aí o A* às vezes perde a melhor rota.',
    waveSpeed: 'Velocidade da onda',
    waveSpeeds: Object.freeze({
      instant: 'Instantânea',
      fast: 'Rápida',
      medium: 'Média',
      slow: 'Lenta',
    }),
  }),
  /** Mini scoreboard in the narrator panel. */
  scoreboard: Object.freeze({
    title: 'Placar neste mapa',
    strategy: 'Algoritmo',
    visited: 'casas examinadas',
    cost: 'custo',
    noRoute: 'sem rota',
    current: '(atual)',
  }),
  /**
   * Narration of search settings changes and of the comparisons between
   * strategies. Templates take already formatted values.
   */
  searchNarration: Object.freeze({
    strategies: Object.freeze({
      astar:
        'Agora a busca é o A*: examina primeiro a casa com o menor f = g + h, somando o que já gastou (g) com o palpite do que falta (h). ' +
        'Acha a rota mais barata examinando poucas casas.',
      dijkstra:
        'Agora a busca é o Dijkstra: examina primeiro a casa com o menor g, o custo até ali, e ignora o palpite. ' +
        'Espalha em círculo para todos os lados: acha a rota mais barata, mas examina muitas casas.',
      greedy:
        'Agora a busca é a gulosa: examina primeiro a casa com o menor h, o palpite até a bandeira, e ignora o que já gastou. ' +
        'Corre para o alvo examinando poucas casas, mas pode errar e pagar mais caro.',
    }),
    heuristics: Object.freeze({
      manhattan: 'Palpite Manhattan: h = casas que faltam na horizontal mais na vertical, como quem só anda em 4 direções.',
      octile:
        'Palpite diagonal (octil): o h conta passos retos e diagonais (cada diagonal vale √2), ' +
        'a menor distância andando em 8 direções sem obstáculos.',
      euclidean:
        'Palpite linha reta: h = a distância em linha reta até a bandeira. Nunca exagera, mas fica mais longe do custo real, ' +
        'então o A* costuma examinar mais casas.',
    }),
    heuristicIgnored: ' O Dijkstra ignora o h, por isso a busca dele não muda.',
    diagonalOn:
      'Diagonal ligada: a busca e o explorador andam em 8 direções (segure duas, ex.: W+D). ' +
      'Cada passo diagonal custa × √2 e nunca corta canto de parede.',
    diagonalOff: 'Diagonal desligada: a busca e o explorador voltam a andar só em 4 direções.',
    diagonalOctile: ' O palpite Manhattan vira o diagonal (octil).',
    diagonalManhattan: ' O palpite volta a ser Manhattan.',
    adjustOff: ({ min }) =>
      `Palpite sem ajuste: o h agora é só a distância, sem multiplicar por ${min}, o custo do terreno mais barato do mapa.`,
    adjustOffNoEffect: ' Neste mapa nada é mais barato que a grama, então o palpite continua sem exagerar.',
    adjustOn: ({ min }) =>
      `Palpite com ajuste: o h volta a ser multiplicado por ${min}, o custo do terreno mais barato do mapa, ` +
      'então nunca exagera e o A* volta a garantir a melhor rota.',
    newRoute: ({ cost }) => ` Rota recalculada com as novas configurações: custo ${cost}.`,
    noRoute: ' Mesmo assim não existe caminho até a bandeira.',
    greedyCostlier: ({ greedy, astar, diff }) =>
      ` A rota da gulosa custa ${greedy}, mas a do A* custa ${astar}: ${diff} a mais. ` +
      'Olhando só o palpite, ela vai direto para a bandeira sem conferir o que já gastou: caiu na armadilha e pagou mais caro.',
    suboptimal: ({ astar, best, min }) =>
      ` O A* achou uma rota de custo ${astar}, mas o Dijkstra mostra que dava para pagar ${best}. ` +
      `O palpite precisa ser admissível: nunca pode exagerar o que falta. Como a estrada custa ${min}, ` +
      'contar 1 por casa que falta exagera o caminho pela estrada, e o A* deixou essa rota de lado.',
  }),
  /**
   * Light pause and step-by-step mode: pause bar, canvas label and the
   * narration of each step. Templates take already formatted values.
   */
  stepMode: Object.freeze({
    badge: 'Pausado',
    step: 'Passo',
    stepLabel: 'Avançar a busca uma casa (tecla →)',
    resume: 'Continuar',
    resumeLabel: 'Continuar o jogo (P)',
    progress: ({ index, total }) => `passo ${index} de ${total}`,
    hLabel: ({ h }) => `h = ${h}`,
    paused:
      'Jogo pausado: o explorador e a onda congelaram. Aperte Passo (ou a tecla →) para ver a busca examinar uma casa por vez; ' +
      'P continua o jogo e Esc abre o menu.',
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
  /** "Jogo" tab of the pause menu. */
  gameSection: Object.freeze({
    creative: 'Modo criativo',
    creativeHint: 'Mostra a barra de ferramentas para pintar terrenos no mapa (tecla C).',
    theme: 'Tema',
    themeHint: 'Sistema segue o tema claro ou escuro do seu aparelho.',
    themes: Object.freeze({
      system: 'Sistema',
      light: 'Claro',
      dark: 'Escuro',
    }),
  }),
  /** "Som" tab of the pause menu. */
  sound: Object.freeze({
    hint: 'Os sons começam depois da primeira tecla ou toque.',
    sfxVolume: 'Volume dos efeitos',
    music: 'Música de fundo',
    musicHint: 'Uma música chiptune simples, em loop. Ela continua nos menus e para na pausa leve (P).',
    musicVolume: 'Volume da música',
    percent: ({ value }) => `${value}%`,
  }),
  /** Sound buttons beside the gear: effects and music on/off (pressed = on). */
  soundToggles: Object.freeze({
    group: 'Som',
    sfx: 'Efeitos sonoros',
    music: 'Música',
    sfxTitle: ({ on }) => (on ? 'Desligar os efeitos sonoros' : 'Ligar os efeitos sonoros'),
    musicTitle: ({ on }) => (on ? 'Desligar a música' : 'Ligar a música'),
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
  /** Virtual D-pad shown on touch screens. */
  touch: Object.freeze({
    dpad: 'Controle direcional: segure um botão para andar',
    directions: Object.freeze({
      up: 'Andar para cima',
      down: 'Andar para baixo',
      left: 'Andar para a esquerda',
      right: 'Andar para a direita',
    }),
  }),
  /** Responsive grid: cell size control ("Jogo" section) and the notice shown when a drawn map no longer fits. */
  resize: Object.freeze({
    cellSize: 'Tamanho da casa',
    cellSizeHint: 'Casas maiores deixam o mapa com menos colunas e linhas.',
    cellSizes: Object.freeze({
      32: 'Pequena',
      40: 'Média',
      52: 'Grande',
      64: 'Enorme',
    }),
    notice: 'A janela mudou de tamanho: refazer o mapa?',
    detail: ({ cols, rows }) => `Refazer gera o mapa pronto com ${cols} × ${rows} casas e apaga o seu desenho.`,
    rebuild: 'Refazer mapa',
    keep: 'Manter',
    keepLabel: 'Manter o desenho atual, esticado na janela',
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
    introTouch:
      'Leve o explorador azul até a bandeira âmbar segurando as setas do direcional na tela. A linha coral é a melhor rota, recalculada a cada passo; ' +
      'a onda mostra a ordem em que a busca examinou as casas: borda âmbar = na fila, escurecida = visitada.',
    mapLoaded: ({ name, lesson }) => `Mapa ${name}. ${lesson}`,
    /** What each ready-made map teaches, narrated when it is loaded. */
    mapLessons: Object.freeze({
      u: 'A bandeira está atrás de um muro em U: compare o A* com a gulosa, que corre para o alvo e entra na armadilha.',
      maze: 'Num labirinto o palpite h quase não ajuda: veja a busca se espalhar pelos corredores até achar a saída.',
      swamp: 'A lama custa 5: o A* só atravessa o pântano quando dar a volta sai mais caro.',
      empty: 'Sem obstáculos, o A* vai quase reto até a bandeira; o Dijkstra se espalha em círculo.',
      city: 'Ruas de estrada custam 0,5. Ligue "Palpite sem ajuste" para ver o A* errar quando o palpite exagera.',
      beach: 'Areia custa 2, água 3 e lama 5: o A* pesa cada terreno para achar a rota mais barata.',
      random: 'Um mapa novo e misturado a cada clique: experimente os três jeitos de procurar.',
    }),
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
  /**
   * About screen: what the game is, where the idea comes from, the keyboard
   * shortcuts and the credits. Each shortcut lists its alternatives; an
   * alternative is a string ('Ctrl+Z': "+" joins keys pressed together,
   * spaces separate keys shown side by side) or {keys, spoken} when the key
   * caps need a spoken name for screen readers.
   */
  about: Object.freeze({
    title: 'Sobre',
    back: 'Voltar',
    backHint: 'Voltar à tela anterior (Esc)',
    gameTitle: 'O jogo',
    game: [
      'A* passo a passo é um jogo para aprender o algoritmo A* brincando. Você leva o explorador azul até a bandeira âmbar, ' +
        'e a cada passo a melhor rota é recalculada e desenhada em coral.',
      'Uma onda mostra a ordem em que a busca examinou as casas, e o narrador explica o que ela fez e por quê. ' +
        'Dá para trocar de algoritmo (A*, Dijkstra e Gulosa), pintar terrenos no modo criativo e pausar para ver a busca ' +
        'avançar uma casa por vez.',
    ],
    ideaTitle: 'De onde vem a ideia',
    idea: [
      'O jogo nasceu do artigo interativo "A* passo a passo", que explica o A* num visualizador: desenhar no mapa, ' +
        'apertar Rodar e assistir. Aqui a mesma ideia virou jogo, com as cores, as fontes, as regras da busca e os mapas do artigo.',
      'O A* foi publicado em 1968 por Peter Hart, Nils Nilsson e Bertram Raphael. Ele examina primeiro a casa com o menor ' +
        'f = g + h: o que já gastou até ali (g) somado a um palpite do que falta até o alvo (h).',
    ],
    shortcutsTitle: 'Atalhos de teclado',
    or: 'ou',
    shortcutGroups: Object.freeze({
      play: 'Jogando',
      creative: 'No modo criativo',
    }),
    shortcuts: Object.freeze({
      play: [
        {
          keys: ['W A S D', { keys: '↑ ← ↓ →', spoken: 'setas' }],
          action: 'Andar. Segure para continuar andando; com a diagonal ligada, segure duas (ex.: W+D).',
        },
        { keys: ['P'], action: 'Pausa leve: o campo fica à vista e a barrinha mostra Passo e Continuar. P de novo continua.' },
        { keys: [{ keys: '→', spoken: 'seta para a direita' }], action: 'Na pausa leve, Passo: a busca examina mais uma casa. Segure para repetir.' },
        { keys: ['Esc'], action: 'Abre o menu de pausa. Nas telas (menu, Sobre...), volta.' },
        { keys: ['Enter'], action: 'Na tela inicial, Iniciar.' },
        { keys: ['C'], action: 'Liga e desliga o modo criativo.' },
      ],
      creative: [
        { keys: [({ last }) => `1–${last}`], action: 'Escolhe a ferramenta da barra (terrenos, borracha, lupa e mover bandeira).' },
        { keys: ['B'], action: 'Troca o pincel entre 1×1 e 3×3.' },
        { keys: ['Ctrl+Z'], action: 'Desfaz.' },
        { keys: ['Ctrl+Y', 'Ctrl+Shift+Z'], action: 'Refaz.' },
      ],
    }),
    creditsTitle: 'Créditos',
    fonts:
      'Fontes Pixelify Sans (títulos) e Rubik (texto), sob a licença SIL Open Font License (OFL). ' +
      'Os arquivos da licença acompanham as fontes no repositório.',
    author: 'Feito por Leonardo Veras.',
    repoLabel: 'Código no GitHub:',
    repoUrl: 'https://github.com/lvleo21/astar-step-by-step',
    repoText: 'github.com/lvleo21/astar-step-by-step',
    newTab: '(abre em nova aba)',
  }),
  /**
   * Title screen (its heading is STRINGS.title), the settings screen opened
   * from it and the pause menu button that goes back to it.
   */
  titleScreen: Object.freeze({
    tagline: 'Leve o explorador até a bandeira e veja a busca pensar, casa por casa.',
    menuLabel: 'Menu da tela inicial',
    start: 'Iniciar',
    startHint: 'Jogar, continuando de onde você parou (Enter)',
    settings: 'Configurações',
    settingsHint: 'Ajustar a busca, os mapas, o jogo e o som antes de jogar',
    about: 'Sobre',
    aboutHint: 'O que é o jogo, de onde vem a ideia, atalhos e créditos',
    guide: 'Como funcionam os algoritmos',
    guideHint: 'Explicação da busca, do A*, de Dijkstra, da Gulosa, das heurísticas e dos custos',
    settingsTitle: 'Configurações',
    back: 'Voltar',
    backHint: 'Voltar à tela inicial (Esc)',
    toTitle: 'Tela inicial',
    toTitleHint: 'Voltar à tela inicial sem perder o jogo',
  }),
});
