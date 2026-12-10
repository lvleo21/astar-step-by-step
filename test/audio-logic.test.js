import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { MusicComposer } from '../src/audio/MusicComposer.js';
import { MusicSequencer } from '../src/audio/MusicSequencer.js';
import { Throttle } from '../src/audio/Throttle.js';

// Pure logic behind the audio adapter (no Web Audio needed).

describe('Throttle', () => {
  it('allows at most one run per interval', () => {
    const throttle = new Throttle(50);
    const allowed = [0, 10, 49, 50, 60, 99, 100, 300].filter((t) => throttle.allow(t));
    assert.deepEqual(allowed, [0, 50, 100, 300]);
  });

  it('reset() allows the next run at once', () => {
    const throttle = new Throttle(1000);
    assert.equal(throttle.allow(0), true);
    assert.equal(throttle.allow(10), false);
    throttle.reset();
    assert.equal(throttle.allow(20), true);
  });
});

describe('MusicComposer', () => {
  it('writes bass, arpeggio and lead notes inside each bar', () => {
    const composer = new MusicComposer({ seed: 3 });
    for (let index = 0; index < 16; index++) {
      const notes = composer.bar(index);
      const voices = new Set(notes.map((note) => note.voice));
      assert.deepEqual([...voices].sort(), ['arp', 'bass', 'lead'], `bar ${index}`);
      for (const note of notes) {
        assert.ok(Number.isInteger(note.midi) && note.midi >= 36 && note.midi <= 96, `midi ${note.midi}`);
        assert.ok(note.step >= 0 && note.step + note.length <= MusicComposer.STEPS_PER_BAR, `bar ${index} step ${note.step}`);
      }
      assert.deepEqual(notes.map((n) => n.step), notes.map((n) => n.step).sort((a, b) => a - b), 'sorted by step');
    }
  });

  it('plays each phrase twice and then varies it', () => {
    const composer = new MusicComposer({ seed: 1 });
    const phrase = MusicComposer.BARS_PER_PHRASE;
    const half = phrase / 2;
    for (let i = 0; i < half; i++) assert.deepEqual(composer.bar(i), composer.bar(i + half));
    const first = Array.from({ length: half }, (_, i) => composer.bar(i));
    const next = Array.from({ length: half }, (_, i) => composer.bar(phrase + i));
    assert.notDeepEqual(next, first);
  });

  it('is reproducible from its seed', () => {
    assert.deepEqual(new MusicComposer({ seed: 9 }).bar(21), new MusicComposer({ seed: 9 }).bar(21));
  });
});

describe('MusicSequencer', () => {
  it('hands out nothing until started', () => {
    const sequencer = new MusicSequencer();
    assert.deepEqual(sequencer.take(10), []);
  });

  it('times the notes on eighth-note steps from the start time', () => {
    const composer = new MusicComposer({ seed: 2 });
    const sequencer = new MusicSequencer({ composer, bpm: 120 });
    assert.equal(sequencer.stepSeconds, 0.25);
    sequencer.start(10);
    const notes = sequencer.take(12); // one bar: 8 steps of 0.25 s
    const expected = composer.bar(0).map((n) => ({ time: 10 + n.step * 0.25, duration: n.length * 0.25, midi: n.midi, voice: n.voice }));
    assert.deepEqual(notes, expected);
  });

  it('never hands out a note twice and keeps the loop going bar after bar', () => {
    const composer = new MusicComposer({ seed: 2 });
    const sequencer = new MusicSequencer({ composer, bpm: 120 });
    sequencer.start(0);
    const notes = [];
    for (let t = 0.1; t <= 40; t += 0.1) notes.push(...sequencer.take(t));
    const expected = [];
    for (let bar = 0; bar < 20; bar++) {
      for (const n of composer.bar(bar)) expected.push({ time: bar * 2 + n.step * 0.25, midi: n.midi, voice: n.voice });
    }
    const strip = ({ time, midi, voice }) => ({ time: Math.round(time * 1000) / 1000, midi, voice });
    assert.deepEqual(notes.map(strip), expected.map(strip));
  });

  it('stop() silences it and resume() carries on from the same step at the new time', () => {
    const composer = new MusicComposer({ seed: 4 });
    const sequencer = new MusicSequencer({ composer, bpm: 120 });
    sequencer.start(0);
    sequencer.take(1); // steps 0..3 of bar 0
    sequencer.stop();
    assert.equal(sequencer.playing, false);
    assert.deepEqual(sequencer.take(100), []);
    sequencer.resume(50);
    const notes = sequencer.take(51); // steps 4..7 of bar 0
    const expected = composer.bar(0).filter((n) => n.step >= 4).map((n) => ({ time: 50 + (n.step - 4) * 0.25, midi: n.midi }));
    assert.deepEqual(notes.map(({ time, midi }) => ({ time, midi })), expected);
  });

  it('start() goes back to the first bar', () => {
    const composer = new MusicComposer({ seed: 4 });
    const sequencer = new MusicSequencer({ composer, bpm: 120 });
    sequencer.start(0);
    sequencer.take(5);
    sequencer.start(100);
    assert.equal(sequencer.take(100.01)[0].midi, composer.bar(0)[0].midi);
  });
});
