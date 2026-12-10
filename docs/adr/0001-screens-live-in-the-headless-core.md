# Screens live in the headless core

The title screen, pause menu, about screen, algorithm guide and the settings opened from the title screen are modelled by `Game` as a stack of screens (commands, a `screenChanged` event and `screen` in the snapshot), not by a UI controller. Adapters are only checked by hand, while `Game` is driven by `node --test`. Keeping the navigation rules in the core lets tests cover them: which screens pause the game, how going back restores a light pause, that every load starts on the title screen, and how a Demo closes the screens and resumes. The UI only renders the top screen and keeps purely visual state, such as the active tab.

## Considered Options

- **Screens only in the UI** (a `ScreenController` in `src/ui/` calling `game.pause()` / `resume()`, like `PauseController` does today): keeps the core free of navigation, but leaves the rules above untested.
