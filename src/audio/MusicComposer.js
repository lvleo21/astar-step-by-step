import { Random } from '../core/Random.js';

/**
 * Procedural chiptune background music: an endless loop over the I–vi–IV–V
 * progression in C major with a bass, an arpeggio and a pentatonic lead.
 * Each 4-bar phrase plays twice; the next phrase gets a new lead and arpeggio
 * drawn from a seeded Random, so the music varies but stays reproducible.
 * Pure logic: notes are MIDI numbers at eighth-note steps.
 */
export class MusicComposer {
  static STEPS_PER_BAR = 8;

  /** Root (bass octave) and triad (MIDI) of each bar of the progression. */
  static #PROGRESSION = Object.freeze([
    Object.freeze({ root: 48, triad: Object.freeze([60, 64, 67]) }), // C
    Object.freeze({ root: 45, triad: Object.freeze([57, 60, 64]) }), // Am
    Object.freeze({ root: 41, triad: Object.freeze([53, 57, 60]) }), // F
    Object.freeze({ root: 43, triad: Object.freeze([55, 59, 62]) }), // G
  ]);

  /** Arpeggio shapes: indices into the triad plus its root an octave up (3). */
  static #ARPEGGIOS = Object.freeze([
    Object.freeze([0, 1, 2, 3, 2, 1, 0, 1]),
    Object.freeze([0, 2, 1, 3, 0, 2, 1, 3]),
    Object.freeze([0, 1, 2, 1, 0, 1, 2, 1]),
    Object.freeze([3, 2, 1, 0, 1, 2, 3, 2]),
  ]);

  /** C major pentatonic over two octaves, for the lead. */
  static #LEAD_SCALE = Object.freeze([72, 74, 76, 79, 81, 84, 86, 88, 91, 93]);

  #seed;

  /** @param {{seed?: number}} [options] */
  constructor({ seed = 1 } = {}) {
    this.#seed = seed;
  }

  /** Bars before the loop moves to a new phrase (a 4-bar phrase played twice). */
  static get BARS_PER_PHRASE() {
    return MusicComposer.#PROGRESSION.length * 2;
  }

  /**
   * Notes of bar `index` (0, 1, 2...), sorted by step.
   * @param {number} index
   * @returns {Array<{step: number, midi: number, length: number, voice: 'bass'|'arp'|'lead'}>}
   *   `step` within the bar (0..7) and `length` in steps
   */
  bar(index) {
    const chord = MusicComposer.#PROGRESSION[index % MusicComposer.#PROGRESSION.length];
    const phrase = Math.floor(index / MusicComposer.BARS_PER_PHRASE);
    const notes = [
      { step: 0, midi: chord.root, length: 3, voice: 'bass' },
      { step: 4, midi: chord.root, length: 2, voice: 'bass' },
      { step: 6, midi: chord.root + 7, length: 2, voice: 'bass' },
    ];
    const tones = [...chord.triad, chord.triad[0] + 12];
    const arpeggio = MusicComposer.#ARPEGGIOS[new Random(this.#seed * 31 + phrase).int(MusicComposer.#ARPEGGIOS.length)];
    arpeggio.forEach((tone, step) => notes.push({ step, midi: tones[tone], length: 1, voice: 'arp' }));
    notes.push(...this.#lead(chord, phrase, index % MusicComposer.#PROGRESSION.length));
    return notes.sort((a, b) => a.step - b.step);
  }

  /** A sparse lead: a chord tone on the downbeat, then a random walk on the pentatonic scale. */
  #lead(chord, phrase, barInPhrase) {
    const random = new Random(this.#seed * 7919 + phrase * 101 + barInPhrase);
    const scale = MusicComposer.#LEAD_SCALE;
    const chordPitches = new Set(chord.triad.map((midi) => midi % 12));
    const onChord = scale.map((midi, i) => (chordPitches.has(midi % 12) ? i : -1)).filter((i) => i >= 0 && i < 6);
    let position = random.pick(onChord);
    const notes = [];
    for (let step = 0; step < MusicComposer.STEPS_PER_BAR; ) {
      const strong = step === 0 || step === 4;
      if (strong || random.next() < 0.45) {
        if (!strong) position = Math.max(0, Math.min(scale.length - 1, position + random.pick([-2, -1, 1, 2])));
        else if (step > 0) position = onChord.reduce((best, i) => (Math.abs(i - position) < Math.abs(best - position) ? i : best));
        const length = step < MusicComposer.STEPS_PER_BAR - 1 && random.next() < 0.4 ? 2 : 1;
        notes.push({ step, midi: scale[position], length, voice: 'lead' });
        step += length;
      } else {
        step++;
      }
    }
    return notes;
  }
}
