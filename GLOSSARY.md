# A* passo a passo

Browser game that teaches A* step by step: the player walks an explorer to a flag while the best route is recomputed and explained in real time.

## Screens and pausing

**Screen** (Tela):
One of the menu views stacked over the field (title screen, pause menu, about screen, algorithm guide, settings); while any screen is open the game is paused.
_Avoid_: Page, view, modal

**Title screen** (Tela inicial):
The screen shown on every page load, over the paused field, with Iniciar, Sobre, Configurações and the algorithm guide.
_Avoid_: Start menu, home, splash

**Pause menu** (Menu de pausa):
The centred, tabbed screen (Busca, Mapas, Jogo, Som) shown over a dimmed field during play; it holds the settings.
_Avoid_: Settings panel, settings drawer, options

**Light pause** (Pausa leve):
A pause with no screen open: the field stays in full view with only the small pause bar; the mode in which step mode is used.
_Avoid_: Quick pause, soft pause

**Step mode** (Passo a passo):
Advancing the current search one examined cell at a time during a light pause.
_Avoid_: Debug mode, stepping

**Algorithm guide** (Como funcionam os algoritmos):
The tabbed screen that explains in detail how the search, A*, Dijkstra, Greedy, the heuristics and terrain costs work.
_Avoid_: Tutorial, help, manual

**Demo** (Demonstração):
A ready-made pairing of a map preset and search settings that shows one lesson of the algorithm guide in the game ("Ver no jogo").
_Avoid_: Lesson, example, scenario
