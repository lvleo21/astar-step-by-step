import { MusicComposer } from './MusicComposer.js';

/**
 * Turns the composer's bars into timed notes for a look-ahead scheduler:
 * take(until) returns every note that starts before `until` and moves the
 * cursor past them, so the caller can schedule them ahead on the audio
 * clock. stop() / resume(time) pause the loop and carry on from the same
 * step at a new time. Pure logic: times are seconds on any clock.
 */
export class MusicSequencer {
  #composer;
  #stepSeconds;
  /** Absolute step (bar × steps per bar + step) of the next note to hand out. */
  #step = 0;
  /** Clock time of #step. */
  #time = 0;
  #playing = false;
  /** Notes of the bar under the cursor (cached: bar() builds a new list). */
  #barIndex = -1;
  #barNotes = [];

  /**
   * @param {object} [options]
   * @param {MusicComposer} [options.composer]
   * @param {number} [options.bpm] quarter notes per minute (a step is an eighth)
   */
  constructor({ composer = new MusicComposer(), bpm = 112 } = {}) {
    if (!(bpm > 0)) throw new RangeError(`Invalid tempo: ${bpm}`);
    this.#composer = composer;
    this.#stepSeconds = 60 / bpm / 2;
  }

  /** Length of one eighth-note step in seconds. */
  get stepSeconds() {
    return this.#stepSeconds;
  }

  get playing() {
    return this.#playing;
  }

  /** Clock time of the next step to hand out. */
  get nextTime() {
    return this.#time;
  }

  /** Start the loop from its first bar at `time`. */
  start(time) {
    this.#step = 0;
    this.resume(time);
  }

  /** Carry on from the step where the loop stopped, now at `time`. */
  resume(time) {
    this.#time = time;
    this.#playing = true;
  }

  stop() {
    this.#playing = false;
  }

  /**
   * Notes starting before `until`, in order, and advance past them.
   * @param {number} until clock time (seconds)
   * @returns {Array<{time: number, duration: number, midi: number, voice: string}>} empty when stopped
   */
  take(until) {
    if (!this.#playing) return [];
    const notes = [];
    const perBar = MusicComposer.STEPS_PER_BAR;
    while (this.#time < until) {
      const bar = Math.floor(this.#step / perBar);
      const within = this.#step % perBar;
      for (const note of this.#notesOfBar(bar)) {
        if (note.step === within) {
          notes.push({ time: this.#time, duration: note.length * this.#stepSeconds, midi: note.midi, voice: note.voice });
        }
      }
      this.#step++;
      this.#time += this.#stepSeconds;
    }
    return notes;
  }

  #notesOfBar(bar) {
    if (bar !== this.#barIndex) {
      this.#barIndex = bar;
      this.#barNotes = this.#composer.bar(bar);
    }
    return this.#barNotes;
  }
}
