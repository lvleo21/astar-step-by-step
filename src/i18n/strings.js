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
    /**
     * Demos ("Ver no jogo" in the algorithm guide), narrated once the demo runs.
     * Each template gets the scoreboard entries with formatted numbers
     * ({visited, cost}) for astar, dijkstra and greedy.
     */
    demos: Object.freeze({
      astar: ({ astar, dijkstra }) =>
        'Demonstração do A*: ele examina primeiro a casa de menor f = g + h. O palpite h puxa a busca para a bandeira, ' +
        `e o g faz ela contornar o muro sem pagar a mais. Examinou ${astar.visited} casas; o Dijkstra examina ` +
        `${dijkstra.visited} para achar a mesma rota, de custo ${astar.cost}.`,
      dijkstra: ({ astar, dijkstra }) =>
        'Demonstração do Dijkstra: ele examina primeiro a casa de menor g e ignora o palpite, então a onda se espalha em círculo. ' +
        `Examinou ${dijkstra.visited} casas; o A* acha a mesma rota, de custo ${dijkstra.cost}, examinando ${astar.visited}.`,
      greedyCostlier: ({ astar, greedy }) =>
        'Demonstração da gulosa, com a diagonal ligada: ela examina primeiro a casa de menor h, corre para dentro do U e só ' +
        `depois dá a volta. Examinou só ${greedy.visited} casas, mas a rota custa ${greedy.cost} e a do A* custa ${astar.cost}: ` +
        'olhando só o palpite, a gulosa paga mais.',
      greedyTie: ({ astar, greedy }) =>
        'Demonstração da gulosa, com a diagonal ligada: ela examina primeiro a casa de menor h e corre para dentro do U antes ' +
        `de dar a volta. Examinou ${greedy.visited} casas, e nesta tela a rota empatou com a do A* (custo ${astar.cost}). ` +
        'Numa janela mais larga o U fica maior, e a volta sai mais cara para ela.',
      heuristics: ({ astar }) =>
        'Demonstração das heurísticas: diagonal ligada e palpite em linha reta, a distância direta até a bandeira. ' +
        `O A* examinou ${astar.visited} casas. Troque o palpite para Manhattan na aba Busca do menu (com a diagonal ele vira ` +
        'octil) e compare a onda.',
      costsSuboptimal: ({ astar, dijkstra }) =>
        'Demonstração do palpite sem ajuste: na Cidade as ruas de estrada custam 0,5, mas o h conta 1 por casa que falta e ' +
        `exagera. O A* deixou as ruas de lado e pagou ${astar.cost}; o Dijkstra, que não usa palpite, achou uma rota de ` +
        `${dijkstra.cost}. Ligue o ajuste de volta na aba Busca para o A* acertar.`,
      costsOptimal: ({ astar }) =>
        'Demonstração do palpite sem ajuste: na Cidade as ruas de estrada custam 0,5, mas o h conta 1 por casa que falta e ' +
        `pode exagerar. Nesta tela o A* ainda achou a rota mais barata, de custo ${astar.cost}.`,
    }),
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
  /**
   * Algorithm guide ("Como funcionam os algoritmos", src/ui/AlgorithmGuide.js):
   * one entry per tab under pages, the mini grid captions under figures.
   * Captions get the numbers of src/ui/guide/GuideFigures.js already
   * formatted; test/guide-figures.test.js checks them against the search.
   */
  guide: Object.freeze({
    title: 'Como funcionam os algoritmos',
    tabsLabel: 'Tópicos',
    /** "Ver no jogo": the Demo at the end of each tab (see DemoButtons). */
    demo: Object.freeze({
      play: 'Ver no jogo',
      loads: Object.freeze({
        astar: 'Carrega o Muro em U com o A*.',
        dijkstra: 'Carrega o mapa Vazio com o Dijkstra.',
        greedy: 'Carrega o Muro em U com a gulosa e a diagonal ligada.',
        heuristics: 'Carrega o mapa Vazio com o A*, a diagonal ligada e o palpite em linha reta.',
        costs: 'Carrega a Cidade com o A* e o palpite sem ajuste.',
      }),
      settingsNote: 'As opções da aba Busca mudam para as da demonstração, e o jogo continua.',
      confirm: 'Isso troca o mapa que você desenhou. Trocar?',
      replace: 'Trocar',
      cancel: 'Cancelar',
    }),
    back: 'Voltar',
    backHint: 'Voltar à tela anterior (Esc)',
    tabs: Object.freeze({
      search: 'Como a busca funciona',
      astar: 'A*',
      dijkstra: 'Dijkstra',
      greedy: 'Gulosa',
      heuristics: 'Heurísticas',
      costs: 'Custos e palpite',
    }),
    legend: Object.freeze({
      explorer: 'Explorador',
      flag: 'Bandeira',
      route: 'Rota',
      examined: 'Examinada',
      queue: 'Na fila',
      next: 'Próxima da fila',
      blocked: 'Passo proibido',
    }),
    terrainsLabel: 'Custo para entrar em cada terreno',
    wallCost: 'não passa',
    pages: Object.freeze({
      search: Object.freeze({
        intro:
          'O jogo não testa todos os caminhos possíveis até a bandeira. Ele faz uma busca: guarda uma fila de casas para examinar, ' +
          'que começa só com a casa do explorador, e repete três passos até chegar à bandeira.',
        steps: [
          'Tira da fila a casa mais promissora.',
          'Examina essa casa: ela fica escurecida no mapa e não volta mais para a fila.',
          'Coloca na fila os vizinhos que ainda não foram examinados, anotando quanto custou chegar em cada um. ' +
            'Se achar um caminho mais barato para um vizinho que já estava na fila, troca a anotação.',
        ],
        end:
          'A busca para quando examina a casa da bandeira. Cada casa lembra de qual vizinho veio, então a rota é refeita ' +
          'de trás para a frente, da bandeira até o explorador. Se a fila esvaziar antes disso, não existe caminho.',
        numbersTitle: 'Os três números',
        numbers: [
          'g: quanto já se gastou do explorador até a casa, somando o custo de cada casa em que se entrou.',
          'h: um palpite de quanto falta até a bandeira. É uma conta rápida, que não enxerga paredes nem terrenos.',
          'f: a soma dos dois, uma estimativa do custo total de uma rota que passe por ali.',
        ],
        formula: 'f = g + h',
        priority:
          'O que muda de um algoritmo para outro é só o número usado para escolher a casa mais promissora: o A* pega a de menor f, ' +
          'o Dijkstra a de menor g e a gulosa a de menor h. Quando dá empate, o jogo prefere a casa de menor h, a que parece mais perto ' +
          'da bandeira. Se ainda empatar, vai a que entrou primeiro na fila.',
        inGame:
          'No jogo, a onda mostra essa busca: as casas escurecidas já foram examinadas e as de borda amarela estão na fila. ' +
          'Na pausa leve (tecla P), o botão Passo (ou a tecla →) examina uma casa por vez, e o narrador mostra o g, o h e o f de cada uma.',
      }),
      astar: Object.freeze({
        intro:
          'O A* escolhe sempre a casa da fila com o menor f. Assim ele pesa as duas coisas: o que já gastou (g) e o que acha que ainda ' +
          'falta (h). Uma casa barata de alcançar, mas longe da bandeira, perde para outra um pouco mais cara que está no caminho certo.',
        formula: 'prioridade = f = g + h',
        guarantee:
          'Se o palpite h nunca passa do custo real que falta, o A* garante a rota mais barata e costuma examinar bem menos casas ' +
          'que o Dijkstra. Um palpite assim se chama admissível. A aba Custos e palpite mostra como o jogo cuida disso e o que ' +
          'acontece quando o palpite exagera.',
        family:
          'Dá para ver os três algoritmos como um só, mudando o peso de cada número: com h = 0, o A* vira o Dijkstra; ' +
          'esquecendo o g, vira a gulosa.',
      }),
      dijkstra: Object.freeze({
        intro:
          'O Dijkstra escolhe sempre a casa da fila com o menor g, o custo do caminho até ela, e não usa palpite nenhum. ' +
          'A busca se espalha como uma onda, para todos os lados ao mesmo tempo, sempre pelas casas mais baratas de alcançar.',
        formula: 'prioridade = g',
        guarantee:
          'Como as casas saem da fila em ordem de custo, quando a bandeira é examinada não existe caminho mais barato até ela: ' +
          'o Dijkstra sempre acha a melhor rota. O preço é examinar muitas casas, até as que ficam para trás do explorador.',
        tie:
          'Quando duas casas da fila têm o mesmo g, o jogo examina primeiro a de menor h. O palpite só desempata; quem manda na ordem é o g.',
      }),
      greedy: Object.freeze({
        intro:
          'A gulosa escolhe sempre a casa da fila com o menor h: a que parece mais perto da bandeira. Ela não olha o g, ' +
          'ou seja, não liga para quanto já gastou para chegar até ali.',
        formula: 'prioridade = h',
        tradeoff:
          'Costuma examinar poucas casas e chegar logo à bandeira, mas não garante a melhor rota. Como o palpite não enxerga ' +
          'paredes nem terrenos, ela pode cair numa armadilha ou atravessar terreno caro.',
        when: 'Ela vale a pena quando o caminho é quase livre e responder rápido importa mais do que pagar o mínimo.',
      }),
      heuristics: Object.freeze({
        intro:
          'A heurística é a conta que dá o palpite h: uma distância rápida até a bandeira, que ignora paredes e terrenos. ' +
          'Quanto mais perto do custo real ela chega, menos casas o A* examina. Mas ela não pode passar do custo real, ' +
          'senão o A* pode perder a melhor rota.',
        axes: 'Nas fórmulas, dx e dy são quantas casas faltam até a bandeira na horizontal e na vertical.',
        manhattan:
          'Manhattan soma as duas: é o tamanho exato do caminho num mapa vazio andando só em 4 direções, ' +
          'como quem anda pelas quadras de uma cidade.',
        manhattanFormula: 'Manhattan: h = dx + dy',
        octile:
          'Octil anda na diagonal enquanto dá e reto no resto: são “menor” passos diagonais de √2 e “maior − menor” passos retos, ' +
          'onde maior e menor são o maior e o menor entre dx e dy. É o tamanho exato do caminho num mapa vazio andando em 8 direções. ' +
          'No jogo, a Manhattan vira octil sozinha quando a diagonal é ligada.',
        octileFormula: 'Octil: h = √2 × menor + (maior − menor)',
        euclidean:
          'Linha reta é a distância de régua, como um pássaro voando até a bandeira. Nunca exagera, mas fica abaixo das outras ' +
          'duas, então o A* costuma examinar mais casas para achar uma rota do mesmo custo.',
        euclideanFormula: 'Linha reta: h = √(dx² + dy²)',
        inGame:
          'Na aba Busca do menu, a opção Heurística escolhe entre Manhattan e Linha reta. Em qualquer uma, o jogo ainda multiplica ' +
          'o h pelo custo do terreno mais barato do mapa (veja Custos e palpite).',
        diagonalTitle: 'Andando na diagonal',
        diagonal:
          'Com a diagonal ligada, a busca e o explorador andam em 8 direções. Um passo diagonal custa o custo do terreno vezes √2 ' +
          '(cerca de 1,41), porque a diagonal de um quadrado é mais comprida que o lado. E não vale cortar canto: o passo diagonal ' +
          'só é permitido se as duas casas ao lado dele estiverem livres de parede.',
      }),
      costs: Object.freeze({
        intro:
          'Cada terreno tem um custo, cobrado ao entrar na casa. A casa onde o explorador já está não conta; a da bandeira conta. ' +
          'Parede não se atravessa.',
        diagonal: 'Com a diagonal ligada, entrar numa casa pela diagonal custa o custo dela × √2: na lama, 5 × 1,41 ≈ 7,1.',
        routes:
          'Os custos explicam por que a rota nem sempre é a mais curta: às vezes vale andar mais casas de grama para não pisar ' +
          'na lama, ou dar uma volta pela estrada.',
        admissibleTitle: 'Um palpite que não exagera',
        admissible:
          'O A* só garante a melhor rota se o palpite for admissível: o h nunca pode ser maior que o custo real do que falta. ' +
          'Contar 1 por casa funciona enquanto nenhum terreno custa menos que 1. A estrada custa 0,5, então, numa rota pela ' +
          'estrada, contar 1 por casa exagera.',
        adjust:
          'Por isso o jogo multiplica o h pelo custo do terreno mais barato que existe no mapa: 0,5 se houver estrada, ' +
          '1 se o mais barato for a grama. Assim o palpite nunca exagera.',
        formula: 'h = distância × custo do terreno mais barato do mapa',
        unadjusted:
          'A opção Palpite sem ajuste, na aba Busca do menu, desliga essa multiplicação: o h passa a ser só a distância. ' +
          'Onde o terreno mais barato é a grama, nada muda. Com estrada, o palpite pode exagerar e o A* às vezes perde a melhor ' +
          'rota, como no mapa Cidade.',
      }),
    }),
    figures: Object.freeze({
      searchStep: Object.freeze({
        caption: ({ examined, queued, f, h }) =>
          `O A* depois de examinar ${examined} casas: a do explorador e a da direita dele. Em cada casa da fila, o g fica em cima ` +
          `à esquerda, o h em cima à direita e o f embaixo. As ${queued} casas da fila empatam em f = ${f}. Ganham as duas com ` +
          `h = ${h}, mais perto da bandeira, e entre elas a que entrou primeiro na fila, marcada como a próxima.`,
      }),
      astarU: Object.freeze({
        caption: ({ cost, visited }) =>
          `Muro em U, andando em 4 direções. O A* achou a rota mais barata, de custo ${cost}, examinando ${visited} casas. ` +
          'Ele também examina o miolo do U: até esbarrar na parede, aquelas casas pareciam boas, porque ficam mais perto da bandeira.',
      }),
      dijkstraWave: Object.freeze({
        caption: ({ cost, visited, mudG }) =>
          'Cada número é o g da casa: quanto custa chegar nela. A cada anel, a onda fica 1 mais cara. A lama custa 5 para entrar, ' +
          `então a casa de lama tem g = ${mudG}, e a rota, de custo ${cost}, desvia dela. A busca examinou ${visited} casas.`,
      }),
      dijkstraU: Object.freeze({
        caption: ({ cost, visited, astarVisited }) =>
          `No mesmo Muro em U da aba A*, o Dijkstra também acha a rota de custo ${cost}, mas examina ${visited} casas, ` +
          `contra ${astarVisited} do A*: quase o mapa todo.`,
      }),
      greedyTrap: Object.freeze({
        panels: ['Gulosa', 'A*'],
        caption: ({ cost, visited, astarCost, astarVisited, straightCost }) =>
          'Muro em U com a diagonal ligada. A gulosa corre reto para dentro do U, porque ali cada casa parece mais perto da ' +
          `bandeira, esbarra na parede e só então dá a volta. Examina só ${visited} casas, mas a rota custa ${cost}; ` +
          `o A* examina ${astarVisited} e paga ${astarCost}. Andando em 4 direções, as duas rotas custariam ${straightCost}: ` +
          'a gulosa entra no U do mesmo jeito, mas ali há muitos caminhos igualmente curtos e ela dá sorte.',
      }),
      greedyMud: Object.freeze({
        panels: ['Gulosa', 'A*'],
        caption: ({ cost, astarCost }) =>
          `Entrar na lama custa 5. A gulosa atravessa a lama em linha reta e paga ${cost}; o A* dá a volta pela grama e paga ${astarCost}.`,
      }),
      heuristics: Object.freeze({
        panels: ['Manhattan', 'Octil', 'Linha reta'],
        caption: ({ manhattan, octile, euclidean }) =>
          'O h de cada casa até a bandeira, no canto de baixo, num mapa vazio. Da casa do explorador, o palpite é ' +
          `${manhattan} na Manhattan, ${octile} na octil e ${euclidean} na linha reta.`,
      }),
      diagonalSteps: Object.freeze({
        caption: ({ straight, diagonal }) =>
          `O custo de cada passo saindo do explorador, na grama: ${straight} em linha reta e ${diagonal} na diagonal. ` +
          'As duas diagonais de cima passariam raspando no canto da parede, então ficam proibidas.',
      }),
      roadGuess: Object.freeze({
        panels: ['Com ajuste', 'Sem ajuste'],
        caption: ({ cost, h, rawCost, rawH }) =>
          `A* num mapa com uma estrada em cima. Com ajuste, o palpite na casa do explorador é ${h} (${rawH} casas × 0,5), ` +
          `e o A* acha a rota pela estrada, de custo ${cost}. Sem ajuste, o palpite é ${rawH}, mais que os ${cost} que realmente ` +
          `faltam: ele exagera, o A* nem chega a examinar a estrada e fica com a rota pela grama, de custo ${rawCost}.`,
      }),
    }),
  }),
});
