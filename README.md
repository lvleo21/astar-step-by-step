# A* passo a passo

Jogo no navegador que ensina o algoritmo A* brincando. Você leva o explorador azul até a bandeira âmbar, e a cada passo a melhor rota é recalculada e desenhada em coral. Uma onda mostra a ordem em que a busca examinou as casas, e um narrador explica o que ela fez e por quê.

![Explorador andando até a bandeira enquanto a rota é recalculada a cada passo](https://github.com/user-attachments/assets/e034710c-c7c7-4c54-88c8-68cab5df9289)

https://github.com/user-attachments/assets/c73ef284-b7ac-4463-8e4e-e3f2a524699e

## Telas

<table>
  <tr>
    <td><img src="https://github.com/user-attachments/assets/0bc23824-cfa8-4cdb-a1d0-b16224dd938e" alt="Tela inicial do jogo" width="100%"></td>
    <td><img src="https://github.com/user-attachments/assets/189c2795-46f1-4aa1-b48a-0f0ed01eba98" alt="Pausa leve com o passo a passo e o narrador explicando a busca" width="100%"></td>
  </tr>
  <tr>
    <td><img src="https://github.com/user-attachments/assets/1e823fe3-54cd-45a4-a624-01fef01a66bd" alt="Guia Como funcionam os algoritmos" width="100%"></td>
    <td><img src="https://github.com/user-attachments/assets/f849b243-428a-4de8-a1e5-6c372d8518cf" alt="Menu de pausa" width="100%"></td>
  </tr>
  <tr>
    <td colspan="2"><img src="https://github.com/user-attachments/assets/03c00541-f711-461e-ad06-05c28d7e7d55" alt="Modo criativo com a barra de ferramentas" width="100%"></td>
  </tr>
</table>

## Índice

- [O que dá para fazer](#o-que-dá-para-fazer)
- [Como jogar](#como-jogar)
- [Algoritmos e regras](#algoritmos-e-regras)
- [Rodando localmente](#rodando-localmente)
- [Testes](#testes)
- [Como o projeto está organizado](#como-o-projeto-está-organizado)
- [Contribuindo](#contribuindo)
- [Créditos](#créditos)

## O que dá para fazer

- **Trocar de algoritmo**: A\*, Dijkstra e Gulosa, lado a lado no placar da casa.
- **Escolher a heurística (o palpite h)**: Manhattan, diagonal (octil) ou linha reta, com a opção de deixar o palpite sem ajuste.
- **Andar na diagonal**: com a opção ligada, a busca e o explorador andam em 8 direções, com custo × √2 e sem cortar canto de parede.
- **Pausa leve e passo a passo**: pause o jogo e avance a busca uma casa por vez, vendo o g, o h e o f de cada uma.
- **Sete mapas prontos**: Muro em U, Vazio, Pântano, Labirinto, Cidade, Praia e Aleatório (um mapa novo a cada clique).
- **Modo criativo**: pinte paredes, lama, areia, água e estradas, use a lupa, mova a bandeira e desfaça ou refaça os passos.
- **Demonstrações do guia**: cada lição de "Como funcionam os algoritmos" tem um botão "Ver no jogo" que carrega o mapa e as configurações certas.
- **Placar por mapa**: compare quantas casas cada algoritmo examinou e qual custo cada um encontrou.
- **Bandeiras que reaparecem**: depois de capturar uma bandeira, outra surge num ponto distante, de preferência atrás de obstáculos ou terrenos caros.
- **Temas e som**: tema claro, escuro ou do sistema; efeitos sonoros e música de fundo opcionais.
- **Funciona no celular**: há um direcional na tela para andar com o dedo.

## Como jogar

| Tecla | Ação |
| --- | --- |
| `W` `A` `S` `D` ou setas | Andar (segure para continuar andando) |
| `W` + `D` (e outras duplas) | Andar na diagonal, com a opção ligada |
| `P` | Pausa leve: o campo fica à vista e aparece o botão Passo |
| `→` | Na pausa leve, avança a busca uma casa (segure para repetir) |
| `Esc` | Abre o menu de pausa; nas telas, volta |
| `Enter` | Na tela inicial, inicia o jogo |
| `C` | Liga e desliga o modo criativo |
| `1`–`8` | Escolhe a ferramenta da barra no modo criativo |
| `B` | Troca o pincel entre 1×1 e 3×3 |
| `Ctrl+Z` / `Ctrl+Y` | Desfaz / refaz no modo criativo |

O menu de pausa (Busca, Mapas, Jogo e Som) reúne as configurações. Tudo o que o jogo precisa está no próprio navegador: a partida e as preferências são guardadas localmente.

## Algoritmos e regras

A busca mantém uma fila de casas para examinar, começando só pela casa do explorador. Em cada passo, ela tira da fila a casa mais promissora, examina essa casa e coloca na fila os vizinhos que ainda não foram examinados. Quando examina a casa da bandeira, para, e a rota é refeita de trás para a frente.

Os três números de cada casa:

- **g**: quanto já se gastou desde o explorador até a casa, somando o custo de cada terreno em que se entrou.
- **h**: um palpite de quanto falta até a bandeira. É uma conta rápida, que não enxerga paredes nem terrenos.
- **f = g + h**: a estimativa do custo total de uma rota que passe pela casa.

O que muda de um algoritmo para outro é só o critério para escolher a casa da fila:

| Algoritmo | Escolhe a casa de menor |
| --- | --- |
| A\* | f = g + h |
| Dijkstra | g (não usa o palpite) |
| Gulosa | h (olha só para a bandeira, não para o custo já gasto) |

Custo para entrar em cada terreno:

| Terreno | Custo |
| --- | --- |
| Estrada | 0,5 |
| Grama | 1 (passo normal) |
| Areia | 2 |
| Água | 3 |
| Lama | 5 |
| Parede | bloqueado |

Como a estrada custa menos que o passo normal, o palpite precisa ser ajustado para continuar sendo otimista: por padrão o h é multiplicado pelo custo do terreno mais barato do mapa. Com a opção "Palpite sem ajuste" desligada, o A\* pode exagerar e perder a melhor rota, o que o próprio jogo mostra e explica.

O guia "Como funcionam os algoritmos", acessível pela tela inicial e pelo menu de pausa, aprofunda tudo isso em seis abas: como a busca funciona, A\*, Dijkstra, Gulosa, heurísticas e custos com palpite.

## Rodando localmente

O projeto é HTML, CSS e JavaScript puro, com módulos ES nativos. Não há frameworks, bundlers nem dependências do npm.

Requisitos:

- Python 3 (para o servidor estático do `npm start`)
- Node.js 22 ou superior (para `npm test` e para a ferramenta de verificação no navegador)

```bash
git clone https://github.com/lvleo21/astar-step-by-step.git
cd astar-step-by-step
npm start
```

Abra http://127.0.0.1:8000 no navegador. Os módulos ES não carregam pela URL `file://`, então é preciso usar o servidor.

## Testes

```bash
npm test
```

O comando roda `node --test` com `node:assert`. Os testes exercitam o núcleo headless (o `Game`, o `Pathfinder`, os mapas, as configurações e os narradores) pelas mesmas costuras que o jogo usa, sem DOM e sem relógio real.

Para verificar a interface num navegador Chromium sem interface gráfica, há a ferramenta `tools/browse.mjs`. Ela envia teclas, cliques, arrastos e toques, executa expressões no jogo e tira capturas de tela:

```bash
node tools/browse.mjs http://127.0.0.1:8000/ '[{"key":"Enter"},{"wait":1000},{"screenshot":"/tmp/jogo.png"}]'
```

O formato dos passos está no cabeçalho do arquivo. Ela precisa de um Chromium (ou `CHROME_BIN` apontando para um).

## Como o projeto está organizado

```
index.html          página única, com o canvas do campo
src/core/           núcleo headless: Game, Pathfinder, Grid, Terrain, mapas, configurações
src/core/maps/      mapas prontos (MapPreset) e o catálogo MapCatalog
src/ui/             adaptadores: renderização em canvas, teclado, toque, áudio, armazenamento
src/ui/layers/      camadas de desenho do campo (rota, onda, terrenos, partículas...)
src/i18n/strings.js todos os textos mostrados ao jogador, em PT-BR
css/                estilos e tema (variáveis CSS)
assets/fonts/       fontes Pixelify Sans e Rubik
test/               testes do núcleo e das regras
tools/browse.mjs    ferramenta de verificação no navegador (não faz parte do jogo)
docs/               ADRs e convenções de agentes
```

A ideia central é que o núcleo não conhece o DOM, o áudio, o relógio nem `Math.random`: ele recebe comandos, avança com `tick(dt)` e emite eventos. Isso deixa as regras testáveis sem navegador.

## Contribuindo

O trabalho acontece pelas issues do GitHub, divididas em sub-issues da especificação ([#1](https://github.com/lvleo21/astar-step-by-step/issues/1)). Antes de mexer no código, vale ler:

- `AGENTS.md`: convenções de desenvolvimento, arquitetura e regras (por exemplo, nunca usar `alert`, `confirm` ou `prompt`).
- `GLOSSARY.md`: o vocabulário do jogo (tela, pausa leve, passo a passo, demonstração...). Use esses termos no código e nos textos.
- `docs/adr/`: decisões de arquitetura registradas.

Ao mudar o comportamento, escreva o teste pelas costuras (`Game`, `Pathfinder`) em vez de testar detalhes internos. Textos novos vão em `src/i18n/strings.js`, e cores novas em `css/main.css`.

## Créditos

- A ideia nasceu do artigo interativo "A\* passo a passo", que explica o A\* num visualizador: desenhar no mapa, apertar Rodar e assistir.
- Fontes Pixelify Sans e Rubik, sob a licença SIL Open Font License (OFL). Os arquivos das licenças estão em `assets/fonts/`.

Ainda não há uma licença definida para o código.
