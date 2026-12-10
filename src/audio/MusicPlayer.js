import { MusicComposer } from './MusicComposer.js';
import { MusicSequencer } from './MusicSequencer.js';
import { Synth } from './Synth.js';

/**
 * Background music on the music bus: a look-ahead scheduler that asks the
 * MusicSequencer for the next notes and plays them on the AudioContext
 * clock. It plays only when audio is unlocked, the musicEnabled setting is
 * on and the game is running or showing a screen (pause menu...): a light
 * pause stops it and leaving it carries on from the same beat, while
 * switching it off starts over next time.
 */
export class MusicPlayer {
  /** How far ahead notes are scheduled (s) and how often the scheduler runs (ms). */
  static LOOKAHEAD_S = 0.25;
  static INTERVAL_MS = 60;
  /** Delay before the first note after (re)starting, so it is never late (s). */
  static START_DELAY_S = 0.06;

  /** Timbre and level of each voice of the composer. */
  static #VOICES = Object.freeze({
    bass: Object.freeze({ type: 'triangle', gain: 0.24, legato: 0.9 }),
    arp: Object.freeze({ type: 'square', gain: 0.035, legato: 0.6 }),
    lead: Object.freeze({ type: 'square', gain: 0.07, legato: 0.85 }),
  });

  #engine;
  #game;
  #sequencer;
  #synth = null;
  #timer = null;
  /** Whether the next start carries on from where the music paused. */
  #resumable = false;
  /** Sources scheduled but not finished, stopped at once when the music stops. */
  #live = new Set();

  /**
   * @param {import('./AudioEngine.js').AudioEngine} engine
   * @param {import('../core/Game.js').Game} game
   * @param {{sequencer?: MusicSequencer}} [options]
   */
  constructor(engine, game, { sequencer = new MusicSequencer({ composer: new MusicComposer({ seed: 1 }) }) } = {}) {
    this.#engine = engine;
    this.#game = game;
    this.#sequencer = sequencer;
  }

  attach() {
    this.#game.on('settingsChanged', ({ key }) => {
      if (key === 'musicEnabled') this.#sync();
    });
    this.#game.on('paused', () => this.#sync());
    this.#game.on('resumed', () => this.#sync());
    this.#game.on('screenChanged', () => this.#sync());
    this.#engine.onUnlock(() => this.#sync());
    this.#sync();
    return this;
  }

  get playing() {
    return this.#timer !== null;
  }

  /** Plain summary for debugging (window.astar.music.state). */
  get state() {
    return { playing: this.playing, scheduled: this.#live.size };
  }

  #sync() {
    const enabled = this.#game.getSetting('musicEnabled');
    const lightPause = this.#game.paused && this.#game.screen === null;
    const shouldPlay = this.#engine.unlocked && enabled && !lightPause;
    if (shouldPlay && !this.playing) this.#start();
    else if (!shouldPlay && this.playing) this.#stop({ resumable: enabled });
  }

  #start() {
    const context = this.#engine.context;
    this.#synth ??= new Synth(context, this.#engine.musicBus);
    const at = context.currentTime + MusicPlayer.START_DELAY_S;
    if (this.#resumable) this.#sequencer.resume(at);
    else this.#sequencer.start(at);
    this.#schedule();
    this.#timer = setInterval(() => this.#schedule(), MusicPlayer.INTERVAL_MS);
  }

  #stop({ resumable }) {
    clearInterval(this.#timer);
    this.#timer = null;
    this.#sequencer.stop();
    this.#resumable = resumable;
    const now = this.#engine.context.currentTime;
    for (const source of this.#live) {
      try {
        source.stop(now);
      } catch {
        // Already stopped.
      }
    }
    this.#live.clear();
  }

  #schedule() {
    const now = this.#engine.context.currentTime;
    // After a stall (background tab, suspended context) skip ahead instead of playing a burst.
    if (this.#sequencer.nextTime < now) this.#sequencer.resume(now + MusicPlayer.START_DELAY_S);
    for (const note of this.#sequencer.take(now + MusicPlayer.LOOKAHEAD_S)) {
      const voice = MusicPlayer.#VOICES[note.voice];
      const source = this.#synth.tone({
        type: voice.type,
        freq: Synth.hz(note.midi),
        at: note.time,
        duration: note.duration * voice.legato,
        gain: voice.gain,
        attack: 0.006,
      });
      this.#live.add(source);
      source.addEventListener('ended', () => this.#live.delete(source), { once: true });
    }
  }
}
