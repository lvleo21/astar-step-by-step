import { TerrainCatalog } from '../core/Terrain.js';
import { Throttle } from './Throttle.js';

/**
 * Listens to the Game's domain events and plays the matching effect:
 * footsteps per terrain, bump, brush, clear, undo / redo, new route, wave
 * and step-mode ticks, victory, no path and pause cues. Bursty events are
 * throttled on the real clock so long waves and fast strokes stay pleasant.
 */
export class GameSoundCues {
  #game;
  #sfx;
  #now;
  #throttles = {
    bump: new Throttle(150),
    paint: new Throttle(60),
    route: new Throttle(200),
    wave: new Throttle(90),
  };
  /** Set by routeChanged when the route was just lost, so noPath plays once per loss. */
  #routeLost = false;

  /**
   * @param {import('../core/Game.js').Game} game
   * @param {import('./Sfx.js').Sfx} sfx
   * @param {{now?: () => number}} [options] real clock in ms (throttling only)
   */
  constructor(game, sfx, { now = () => performance.now() } = {}) {
    this.#game = game;
    this.#sfx = sfx;
    this.#now = now;
  }

  attach() {
    const game = this.#game;
    const sfx = this.#sfx;
    game.on('moved', ({ to }) => sfx.step(GameSoundCues.#terrainKey(game, to)));
    game.on('bumped', () => this.#throttled('bump', () => sfx.bump()));
    game.on('painted', ({ terrain }) => this.#throttled('paint', () => sfx.paint(TerrainCatalog.info(terrain).key)));
    game.on('mapCleared', () => sfx.clear());
    game.on('undone', () => sfx.undo());
    game.on('redone', () => sfx.redo());
    game.on('routeChanged', (change) => this.#onRouteChanged(change));
    game.on('noPath', () => {
      if (this.#routeLost) sfx.noPath();
      this.#routeLost = false;
    });
    game.on('waveTick', ({ step, total }) => this.#throttled('wave', () => sfx.waveTick(total > 0 ? step / total : 1)));
    game.on('searchStepped', ({ isGoal, isLast, found }) => sfx.searchStep({ goal: isGoal, exhausted: isLast && !found }));
    game.on('flagCaptured', () => sfx.victory());
    game.on('paused', () => sfx.paused());
    game.on('resumed', () => sfx.resumed());
    return this;
  }

  /**
   * Chime only for a real change of route: not when the explorer just walked
   * along it, not for the first route of a map, not after a capture (the
   * victory jingle plays) and not when it was lost (noPath plays).
   */
  #onRouteChanged({ route, previous, reason, followsPrevious }) {
    this.#routeLost = !route.found && (!previous || previous.found);
    if (followsPrevious || !previous || !route.found || reason === 'flagCaptured') return;
    this.#throttled('route', () => this.#sfx.route());
  }

  #throttled(name, play) {
    if (this.#throttles[name].allow(this.#now())) play();
  }

  static #terrainKey(game, cell) {
    return TerrainCatalog.info(game.snapshot().grid.get(cell)).key;
  }
}
