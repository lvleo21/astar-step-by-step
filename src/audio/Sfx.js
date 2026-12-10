import { Synth } from './Synth.js';

/**
 * The game's named chiptune sound effects, synthesised on the effects bus.
 * Every call is silent before the first interaction, when muted, with effects
 * switched off (sfxEnabled) or at volume 0. Knows nothing about the Game:
 * GameSoundCues decides when to play.
 */
export class Sfx {
  /** Pitch of the brush blip per painted terrain (eraser = grass). */
  static #PAINT_HZ = Object.freeze({ wall: 196, mud: 247, sand: 330, water: 392, road: 494, grass: 587 });

  #engine;
  #synth = null;

  /** @param {import('./AudioEngine.js').AudioEngine} engine */
  constructor(engine) {
    this.#engine = engine;
  }

  /**
   * One footstep; the timbre depends on the terrain stepped on.
   * @param {string} terrain TerrainCatalog key: grass, mud, sand, water or road
   */
  step(terrain) {
    const s = this.#voice();
    if (!s) return;
    const at = s.now;
    switch (terrain) {
      case 'mud': // slow squelch: a muffled sweep down and a low wobble
        s.noise({ filter: 'lowpass', freq: 900, to: 180, q: 4, at, duration: 0.16, gain: 0.32 });
        s.tone({ type: 'sine', freq: 120, to: 60, at, duration: 0.14, gain: 0.18 });
        break;
      case 'water': // splash and a bubbly bloop
        s.noise({ filter: 'bandpass', freq: 2200, to: 700, q: 1.5, at, duration: 0.14, gain: 0.3 });
        s.tone({ type: 'sine', freq: 420, to: 900, at: at + 0.02, duration: 0.07, gain: 0.12 });
        break;
      case 'sand': // dry crunch: two short high bursts
        s.noise({ filter: 'highpass', freq: 3500, q: 0.7, at, duration: 0.05, gain: 0.16 });
        s.noise({ filter: 'highpass', freq: 4500, q: 0.7, at: at + 0.035, duration: 0.04, gain: 0.11 });
        break;
      case 'road': // crisp tap on a hard surface
        s.tone({ type: 'square', freq: 1100, to: 700, at, duration: 0.025, gain: 0.07 });
        s.noise({ filter: 'highpass', freq: 2000, q: 1, at, duration: 0.02, gain: 0.12 });
        break;
      default: // grass: soft rustle with a little thump
        s.noise({ filter: 'lowpass', freq: 1400, q: 0.8, at, duration: 0.06, gain: 0.2 });
        s.tone({ type: 'triangle', freq: 170, to: 110, at, duration: 0.05, gain: 0.14 });
    }
  }

  /** Walking into a wall. */
  bump() {
    const s = this.#voice();
    if (!s) return;
    s.tone({ type: 'square', freq: 130, to: 65, duration: 0.11, gain: 0.14 });
    s.noise({ filter: 'lowpass', freq: 400, q: 1, duration: 0.08, gain: 0.25 });
  }

  /** @param {string} terrain TerrainCatalog key painted by the brush */
  paint(terrain) {
    const s = this.#voice();
    if (!s) return;
    const freq = Sfx.#PAINT_HZ[terrain] ?? 440;
    s.tone({ type: 'square', freq, to: freq * 1.12, duration: 0.045, gain: 0.07 });
  }

  /** The whole map back to grass: a sweeping whoosh down. */
  clear() {
    const s = this.#voice();
    if (!s) return;
    s.noise({ filter: 'bandpass', freq: 3000, to: 300, q: 2, duration: 0.3, gain: 0.22 });
    s.tone({ type: 'triangle', freq: 880, to: 220, duration: 0.28, gain: 0.12 });
  }

  undo() {
    this.#notes([659, 494], { type: 'square', length: 0.06, gain: 0.08 });
  }

  redo() {
    this.#notes([494, 659], { type: 'square', length: 0.06, gain: 0.08 });
  }

  /** A new route: a light rising chime, slightly after whatever caused it. */
  route() {
    this.#notes([784, 1175], { type: 'triangle', length: 0.07, gain: 0.1, delay: 0.05 });
  }

  /**
   * One tick of the search wave.
   * @param {number} progress 0..1 of the wave, raises the pitch
   */
  waveTick(progress) {
    const s = this.#voice();
    if (!s) return;
    s.tone({ type: 'sine', freq: 900 + 700 * Math.min(1, Math.max(0, progress)), duration: 0.02, gain: 0.035 });
  }

  /**
   * Step mode: one examined cell.
   * @param {{goal?: boolean, exhausted?: boolean}} [outcome] reached the flag / the open list ran out
   */
  searchStep({ goal = false, exhausted = false } = {}) {
    if (goal) this.#notes([1047, 1319, 1568], { type: 'square', length: 0.05, gain: 0.07 });
    else if (exhausted) this.#notes([392, 311], { type: 'triangle', length: 0.08, gain: 0.12 });
    else this.#notes([740], { type: 'triangle', length: 0.04, gain: 0.1 });
  }

  /** Flag captured: a short fanfare over a bass line. */
  victory() {
    const s = this.#voice();
    if (!s) return;
    const at = s.now;
    [72, 76, 79, 84].forEach((midi, i) => s.tone({ type: 'square', freq: Synth.hz(midi), at: at + i * 0.08, duration: 0.09, gain: 0.09 }));
    s.tone({ type: 'square', freq: Synth.hz(79), at: at + 0.34, duration: 0.1, gain: 0.08 });
    s.tone({ type: 'square', freq: Synth.hz(84), at: at + 0.44, duration: 0.32, gain: 0.09 });
    [48, 55, 60].forEach((midi, i) => s.tone({ type: 'triangle', freq: Synth.hz(midi), at: at + i * 0.16, duration: 0.18, gain: 0.16 }));
  }

  /** No path to the flag: a gentle falling "uh-oh". */
  noPath() {
    this.#notes([392, 311, 233], { type: 'triangle', length: 0.12, gain: 0.16 });
  }

  paused() {
    const s = this.#voice();
    if (s) s.tone({ type: 'sine', freq: 660, to: 392, duration: 0.12, gain: 0.12 });
  }

  resumed() {
    const s = this.#voice();
    if (s) s.tone({ type: 'sine', freq: 392, to: 660, duration: 0.12, gain: 0.12 });
  }

  /** Feedback while adjusting the effects volume. */
  preview() {
    this.#notes([659, 988], { type: 'square', length: 0.06, gain: 0.08 });
  }

  /** A short phrase of plain notes (Hz). */
  #notes(frequencies, { type, length, gain, delay = 0 }) {
    const s = this.#voice();
    if (!s) return;
    const at = s.now + delay;
    frequencies.forEach((freq, i) => s.tone({ type, freq, at: at + i * length, duration: length * 1.1, gain }));
  }

  /** The synth on the effects bus, or null when nothing would be heard. */
  #voice() {
    if (!this.#engine.sfxAudible) return null;
    this.#synth ??= new Synth(this.#engine.context, this.#engine.sfxBus);
    return this.#synth;
  }
}
