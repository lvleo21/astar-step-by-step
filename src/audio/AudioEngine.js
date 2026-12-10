/**
 * Web Audio adapter: owns the single AudioContext and the mixer
 * (sources → effects / music bus → master → speakers). Browsers only allow
 * audio after a user gesture, so the context is created (or resumed) on the
 * first keydown or pointerdown seen by unlockOn(); before that nothing can
 * play. The core never sees any of this: volumes come from Game settings.
 */
export class AudioEngine {
  /** Overall headroom so layered chiptune voices do not clip. */
  static MASTER_GAIN = 0.7;
  /** Time constant of volume changes (s): smooth, but quick to follow a slider. */
  static VOLUME_SMOOTHING_S = 0.03;

  #AudioContextClass;
  #context = null;
  #master = null;
  #sfxBus = null;
  #musicBus = null;
  #sfxVolume;
  #musicVolume;
  #muted = false;
  #unlockListeners = [];
  #targets = [];
  #onGesture = () => this.unlock();

  /**
   * @param {object} [options]
   * @param {number} [options.sfxVolume] 0..1
   * @param {number} [options.musicVolume] 0..1
   * @param {typeof AudioContext} [options.AudioContextClass] defaults to the browser's (none → audio stays off)
   */
  constructor({ sfxVolume = 0.6, musicVolume = 0.4, AudioContextClass = globalThis.AudioContext ?? globalThis.webkitAudioContext } = {}) {
    this.#AudioContextClass = AudioContextClass;
    this.#sfxVolume = sfxVolume;
    this.#musicVolume = musicVolume;
  }

  /** Unlock audio on the first keydown or pointerdown on `target` (and resume it on later ones if suspended). */
  unlockOn(target = window) {
    target.addEventListener('keydown', this.#onGesture, true);
    target.addEventListener('pointerdown', this.#onGesture, true);
    this.#targets.push(target);
    return this;
  }

  detach() {
    for (const target of this.#targets) {
      target.removeEventListener('keydown', this.#onGesture, true);
      target.removeEventListener('pointerdown', this.#onGesture, true);
    }
    this.#targets = [];
  }

  /**
   * Follow the sound settings of the game: effects and music volumes.
   * @param {import('../core/Game.js').Game} game
   */
  bindSettings(game) {
    this.sfxVolume = game.getSetting('sfxVolume');
    this.musicVolume = game.getSetting('musicVolume');
    game.on('settingsChanged', ({ key, value }) => {
      if (key === 'sfxVolume') this.sfxVolume = value;
      else if (key === 'musicVolume') this.musicVolume = value;
    });
    return this;
  }

  /**
   * Create the context and the mixer on the first call (must run inside a
   * user gesture); later calls resume a suspended context.
   * @returns {boolean} whether audio is available
   */
  unlock() {
    if (!this.#AudioContextClass) return false;
    const first = !this.#context;
    if (first) this.#build();
    if (this.#context.state === 'suspended') this.#context.resume().catch(() => {});
    if (first) for (const listener of this.#unlockListeners) listener();
    return true;
  }

  /** @param {() => void} listener called once, right after the context is created */
  onUnlock(listener) {
    this.#unlockListeners.push(listener);
    return this;
  }

  /** Whether the context exists, i.e. the player already interacted. */
  get unlocked() {
    return this.#context !== null;
  }

  /** @returns {AudioContext|null} null before the first interaction */
  get context() {
    return this.#context;
  }

  /** Destination of sound effects (null before the first interaction). */
  get sfxBus() {
    return this.#sfxBus;
  }

  /** Destination of the background music (null before the first interaction). */
  get musicBus() {
    return this.#musicBus;
  }

  /** Whether an effect played now would be heard. */
  get sfxAudible() {
    return this.unlocked && !this.#muted && this.#sfxVolume > 0;
  }

  get sfxVolume() {
    return this.#sfxVolume;
  }

  set sfxVolume(volume) {
    this.#sfxVolume = volume;
    this.#apply(this.#sfxBus, volume);
  }

  get musicVolume() {
    return this.#musicVolume;
  }

  set musicVolume(volume) {
    this.#musicVolume = volume;
    this.#apply(this.#musicBus, volume);
  }

  get muted() {
    return this.#muted;
  }

  /** Silence everything (effects and music) without touching the volumes. */
  set muted(muted) {
    this.#muted = Boolean(muted);
    if (this.#master) this.#ramp(this.#master.gain, this.#muted ? 0 : AudioEngine.MASTER_GAIN);
  }

  /** Plain summary for debugging (window.astar.audio.state). */
  get state() {
    return {
      unlocked: this.unlocked,
      context: this.#context?.state ?? 'none',
      muted: this.#muted,
      sfxVolume: this.#sfxVolume,
      musicVolume: this.#musicVolume,
    };
  }

  #build() {
    const context = new this.#AudioContextClass();
    this.#context = context;
    this.#master = context.createGain();
    this.#master.gain.value = this.#muted ? 0 : AudioEngine.MASTER_GAIN;
    this.#master.connect(context.destination);
    this.#sfxBus = context.createGain();
    this.#musicBus = context.createGain();
    this.#sfxBus.gain.value = AudioEngine.#curve(this.#sfxVolume);
    this.#musicBus.gain.value = AudioEngine.#curve(this.#musicVolume);
    this.#sfxBus.connect(this.#master);
    this.#musicBus.connect(this.#master);
  }

  #apply(bus, volume) {
    if (bus) this.#ramp(bus.gain, AudioEngine.#curve(volume));
  }

  #ramp(param, value) {
    const now = this.#context.currentTime;
    param.cancelScheduledValues(now);
    param.setTargetAtTime(value, now, AudioEngine.VOLUME_SMOOTHING_S);
  }

  /** Sliders feel linear to the ear with a squared gain. */
  static #curve(volume) {
    return volume * volume;
  }
}
