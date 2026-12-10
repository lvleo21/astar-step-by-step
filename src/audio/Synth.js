/**
 * Chiptune building blocks on one output node: an enveloped oscillator
 * (square, triangle...) with an optional pitch slide, and a filtered noise
 * burst. Every sound of the game is built from these; no audio files.
 * Times are AudioContext seconds; each call returns its source node so a
 * caller can stop it early.
 */
export class Synth {
  /** Envelopes end at this level: exponential ramps cannot reach 0. */
  static #FLOOR = 0.0001;
  /** One second of white noise per context, shared by every Synth. */
  static #noiseBuffers = new WeakMap();

  #context;
  #output;

  /**
   * @param {BaseAudioContext} context
   * @param {AudioNode} output where the sounds go (an AudioEngine bus)
   */
  constructor(context, output) {
    this.#context = context;
    this.#output = output;
  }

  /** Frequency (Hz) of a MIDI note number (69 = A4 = 440 Hz). */
  static hz(midi) {
    return 440 * 2 ** ((midi - 69) / 12);
  }

  get now() {
    return this.#context.currentTime;
  }

  /**
   * An oscillator note with a fast attack and an exponential decay.
   * @param {object} note
   * @param {number} note.freq start frequency (Hz)
   * @param {number} [note.to] slide to this frequency by the end of the note
   * @param {OscillatorType} [note.type]
   * @param {number} [note.at] start time (defaults to now)
   * @param {number} [note.duration] seconds
   * @param {number} [note.gain] peak level
   * @param {number} [note.attack] seconds
   * @returns {OscillatorNode}
   */
  tone({ freq, to, type = 'square', at = this.now, duration = 0.1, gain = 0.2, attack = 0.004 }) {
    const context = this.#context;
    const osc = context.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, at + duration);
    const amp = this.#envelope(at, duration, gain, attack);
    osc.connect(amp);
    osc.start(at);
    osc.stop(at + duration + 0.02);
    osc.addEventListener('ended', () => amp.disconnect(), { once: true });
    return osc;
  }

  /**
   * A burst of white noise through a filter (steps, splashes, thuds).
   * @param {object} burst
   * @param {BiquadFilterType} [burst.filter]
   * @param {number} [burst.freq] filter frequency (Hz)
   * @param {number} [burst.to] sweep the filter to this frequency
   * @param {number} [burst.q]
   * @param {number} [burst.at]
   * @param {number} [burst.duration]
   * @param {number} [burst.gain]
   * @returns {AudioBufferSourceNode}
   */
  noise({ filter = 'lowpass', freq = 1000, to, q = 1, at = this.now, duration = 0.08, gain = 0.2, attack = 0.002 }) {
    const context = this.#context;
    const source = context.createBufferSource();
    source.buffer = Synth.#noiseBuffer(context);
    const biquad = context.createBiquadFilter();
    biquad.type = filter;
    biquad.Q.value = q;
    biquad.frequency.setValueAtTime(freq, at);
    if (to) biquad.frequency.exponentialRampToValueAtTime(to, at + duration);
    const amp = this.#envelope(at, duration, gain, attack);
    source.connect(biquad);
    biquad.connect(amp);
    // Start at a random offset so repeated bursts do not sound identical.
    source.start(at, Math.random() * 0.5);
    source.stop(at + duration + 0.02);
    source.addEventListener('ended', () => {
      biquad.disconnect();
      amp.disconnect();
    }, { once: true });
    return source;
  }

  #envelope(at, duration, gain, attack) {
    const amp = this.#context.createGain();
    amp.gain.setValueAtTime(Synth.#FLOOR, at);
    amp.gain.linearRampToValueAtTime(gain, at + Math.min(attack, duration / 2));
    amp.gain.exponentialRampToValueAtTime(Synth.#FLOOR, at + duration);
    amp.connect(this.#output);
    return amp;
  }

  static #noiseBuffer(context) {
    let buffer = Synth.#noiseBuffers.get(context);
    if (!buffer) {
      buffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      Synth.#noiseBuffers.set(context, buffer);
    }
    return buffer;
  }
}
