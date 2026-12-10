import { NumberFormat } from '../i18n/NumberFormat.js';
import { STRINGS } from '../i18n/strings.js';
import { Terrain, TerrainCatalog } from './Terrain.js';

/**
 * @typedef {object} NarratorMessage
 * @property {number} id increases every time the text changes (adapters re-render on change)
 * @property {string} kind what produced it: 'intro' | 'terrain' | 'route' | 'noPath' | 'flagCaptured'
 * @property {string} text PT-BR message
 */

/**
 * Headless narrator: listens to the Game's domain events and keeps the
 * current PT-BR message explaining the latest thing that happened.
 * Add a handler here (and a template in strings.js) for each new kind of
 * narration (e.g. search steps, strategy changes).
 */
export class Narrator {
  #message = { id: 0, kind: 'intro', text: STRINGS.narrator.intro };
  /** Last terrain key the explorer entered, to skip repeats. */
  #lastTerrainKey = null;
  /** Cell of the last terrain narration, so the route recompute that follows it does not hide it. */
  #terrainCell = -1;

  /** @param {import('./EventEmitter.js').EventEmitter} source usually the Game */
  constructor(source) {
    source.on('enteredTerrain', (payload) => this.#onEnteredTerrain(payload));
    source.on('routeChanged', (payload) => this.#onRouteChanged(payload));
    source.on('noPath', () => this.#say('noPath', STRINGS.narrator.noPath));
    source.on('flagCaptured', (payload) => this.#onFlagCaptured(payload));
    source.on('moved', ({ to }) => {
      if (to !== this.#terrainCell) this.#terrainCell = -1;
    });
  }

  /** @returns {NarratorMessage} */
  get message() {
    return this.#message;
  }

  /** @returns {NarratorMessage} */
  toJSON() {
    return { ...this.#message };
  }

  #say(kind, text) {
    if (this.#message.kind === kind && this.#message.text === text) return;
    this.#message = { id: this.#message.id + 1, kind, text };
  }

  /** @param {{cell: number, terrain: number, key: string, cost: number}} payload */
  #onEnteredTerrain({ cell, key, cost }) {
    const previousKey = this.#lastTerrainKey;
    this.#lastTerrainKey = key;
    if (key === previousKey) return;
    const base = TerrainCatalog.cost(Terrain.GRASS);
    // Plain grass is only worth a word when coming back from another terrain.
    if (cost === base && previousKey === null) return;
    const values = { name: STRINGS.terrain[key] ?? key, cost: NumberFormat.decimal(cost), base: NumberFormat.decimal(base) };
    const template = cost > base ? 'terrainSlow' : cost < base ? 'terrainFast' : 'terrainBase';
    this.#say('terrain', STRINGS.narrator[template](values));
    this.#terrainCell = cell;
  }

  #onRouteChanged({ route, previous, reason, followsPrevious }) {
    // Initial search / map load (the intro or noPath speaks), plain steps along
    // the route, and lost routes (noPath speaks) are not narrated here.
    if (!previous || followsPrevious || !route.found) return;
    const terrainCell = this.#terrainCell;
    this.#terrainCell = -1;
    // The terrain message just narrated already explains this step's recompute.
    if (reason === 'moved' && route.path[0] === terrainCell) return;

    const t = STRINGS.narrator;
    const cost = NumberFormat.decimal(route.cost);
    if (!previous.found) {
      this.#say('route', t.routeOpened({ cost }));
      return;
    }
    const template = { moved: t.routeMoved, settings: t.routeSettings }[reason] ?? t.routeMap;
    let text = template({ cost });
    // After a step the old cost was measured from another cell, so only compare otherwise.
    if (reason !== 'moved' && previous.cost !== route.cost) text += t.routeWas({ cost: NumberFormat.decimal(previous.cost) });
    this.#say('route', text);
  }

  /** Emitted after the route to the new flag was computed, so it replaces that route message. */
  #onFlagCaptured({ count, route }) {
    const t = STRINGS.narrator;
    // The flag always respawns on a reachable cell, so there is a route to announce.
    this.#say('flagCaptured', t.flagCaptured({ count }) + t.flagRoute({ cost: NumberFormat.decimal(route.cost) }));
  }
}
