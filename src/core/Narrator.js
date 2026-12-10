import { NumberFormat } from '../i18n/NumberFormat.js';
import { STRINGS } from '../i18n/strings.js';
import { SearchCommentary } from './SearchCommentary.js';
import { Terrain, TerrainCatalog } from './Terrain.js';

/**
 * @typedef {object} NarratorMessage
 * @property {number} id increases every time the text changes (adapters re-render on change)
 * @property {string} kind what produced it: 'intro' | 'terrain' | 'route' | 'noPath' | 'flagCaptured' | 'compare' | 'magnifier' | 'map' | 'demo'
 *   (search settings changes are narrated as 'route': they explain why the route was recomputed)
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
  /** Explains search settings changes and compares the strategies after each recompute. */
  #commentary = new SearchCommentary();

  /** @param {import('./EventEmitter.js').EventEmitter} source usually the Game */
  constructor(source) {
    source.on('enteredTerrain', (payload) => this.#onEnteredTerrain(payload));
    source.on('routeChanged', (payload) => this.#onRouteChanged(payload));
    source.on('noPath', () => this.#say('noPath', STRINGS.narrator.noPath));
    source.on('flagCaptured', (payload) => this.#onFlagCaptured(payload));
    source.on('moved', ({ to }) => {
      if (to !== this.#terrainCell) this.#terrainCell = -1;
    });
    source.on('paused', () => this.#say('pause', STRINGS.stepMode.paused));
    // Leaving the title screen on load is not a resume: the intro keeps speaking.
    source.on('resumed', () => {
      if (this.#message.kind !== 'intro') this.#say('pause', STRINGS.stepMode.resumed);
    });
    source.on('searchStepped', (payload) => this.#onSearchStepped(payload));
    source.on('scoreboardUpdated', (payload) => {
      const message = this.#commentary.comment(payload);
      if (message) this.#say(message.kind, message.text);
    });
    source.on('cellInspected', (payload) => this.#onCellInspected(payload));
    source.on('demoStarted', (payload) => this.#onDemoStarted(payload));
    // The first map load happens while the game is built: the intro speaks then.
    let loads = 0;
    source.on('mapLoaded', ({ map }) => {
      if (loads++ > 0) this.#onMapLoaded(map);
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

  #onMapLoaded(map) {
    this.#lastTerrainKey = null;
    this.#terrainCell = -1;
    const lesson = map ? STRINGS.narrator.mapLessons[map] : null;
    if (!lesson) return;
    this.#say('map', STRINGS.narrator.mapLoaded({ name: STRINGS.maps[map] ?? map, lesson }));
  }

  /** A demo explains its lesson with the numbers of the scoreboard it produced. */
  #onDemoStarted({ demo, scoreboard }) {
    const entries = {};
    for (const [strategy, { visited, cost }] of Object.entries(scoreboard)) {
      entries[strategy] = { visited, cost: cost === null ? STRINGS.narrator.noCost : NumberFormat.decimal(cost) };
    }
    const t = STRINGS.narrator.demos;
    const { astar, dijkstra, greedy } = scoreboard;
    const template = {
      greedy: greedy.cost > astar.cost + 1e-9 ? t.greedyCostlier : t.greedyTie,
      costs: astar.cost > dijkstra.cost + 1e-9 ? t.costsSuboptimal : t.costsOptimal,
    }[demo] ?? t[demo];
    this.#say('demo', template(entries));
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

  /** One examined cell in step mode, explained like the article. */
  #onSearchStepped({ index, total, step, x, y, strategy, isGoal, isLast, found }) {
    const t = STRINGS.stepMode;
    const d = NumberFormat.decimal;
    let text = t.stepHeader({ index: index + 1, total, x: x + 1, y: y + 1 });
    text += index === 0 ? t.reasonStart : (t.reasons[strategy] ?? t.reasons.astar);
    text += t.sum({ g: d(step.g), h: d(step.h), f: d(step.f) });
    if (isGoal) {
      text += t.goal;
    } else {
      text += t.added({ count: step.added.length });
      if (step.updated.length) text += t.updated({ count: step.updated.length });
      if (isLast && !found) text += t.exhausted;
    }
    this.#say('step', text);
  }

  /** Magnifier over a cell: its g + h = f in the current search, or why it has none. */
  #onCellInspected({ x, y, key, walkable, reached, examined, g, h, f }) {
    const t = STRINGS.magnifier;
    const d = NumberFormat.decimal;
    const where = { x: x + 1, y: y + 1, name: STRINGS.terrain[key] ?? key };
    let text;
    if (!walkable) text = t.wall(where);
    else if (!reached) text = t.unreached({ ...where, h: d(h) });
    else text = t.reached({ ...where, g: d(g), h: d(h), f: d(f) }) + (examined ? t.examined : t.queued);
    this.#say('magnifier', text);
  }
}
