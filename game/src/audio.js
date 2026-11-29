// Sound, synthesized live with WebAudio: no audio files, no network. A soft two-note pad hums
// underneath the whole session, and each charm that settles home rings one low chime. Both get
// quieter as the dusk deepens, so the session ends almost silent. The context is created on the
// player's first gesture, as browsers require, and M hushes it entirely.

import { AUDIO } from './config.js';

export function createAudio() {
  let context = null;
  let padGain = null;
  let master = null;
  let muted = false;
  let started = false;

  function ensure() {
    if (context !== null) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.9;
      master.connect(context.destination);
      padGain = context.createGain();
      padGain.gain.value = 0;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 620;
      padGain.connect(filter);
      filter.connect(master);
      // Two slow sines a fifth apart, beating almost imperceptibly: the room's hum.
      for (const frequency of [110, 164.81]) {
        const osc = context.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = frequency;
        osc.connect(padGain);
        osc.start();
      }
      const lfo = context.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.07;
      const lfoGain = context.createGain();
      lfoGain.gain.value = 0.02;
      lfo.connect(lfoGain);
      lfoGain.connect(padGain.gain);
      lfo.start();
      return true;
    } catch {
      return false;
    }
  }

  /** Begin the pad after the player's first gesture; safe to call more than once. */
  function begin() {
    if (started || !ensure()) return;
    started = true;
    if (context.state === 'suspended') context.resume().catch(() => {});
    padGain.gain.setTargetAtTime(AUDIO.padEvening, context.currentTime, 2.5);
  }

  /** Follow the dusk: the pad thins as the room darkens. */
  function setDusk(dusk) {
    if (!started) return;
    const level = AUDIO.padEvening + (AUDIO.padNight - AUDIO.padEvening) * dusk;
    padGain.gain.setTargetAtTime(muted ? 0 : level, context.currentTime, 1.2);
  }

  /** One soft chime, higher and warmer for each nest that fills. */
  function chime(nestIndex) {
    if (!started || muted) return;
    const frequency = AUDIO.chimeNotes[Math.min(nestIndex, AUDIO.chimeNotes.length - 1)];
    const now = context.currentTime;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);
    gain.connect(master);
    const osc = context.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = frequency;
    osc.connect(gain);
    osc.start(now);
    osc.stop(now + 3.4);
    const fifth = context.createOscillator();
    fifth.type = 'triangle';
    fifth.frequency.value = frequency * 1.5;
    const fifthGain = context.createGain();
    fifthGain.gain.setValueAtTime(0, now);
    fifthGain.gain.linearRampToValueAtTime(0.05, now + 0.03);
    fifthGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.2);
    fifth.connect(fifthGain);
    fifthGain.connect(master);
    fifth.start(now);
    fifth.stop(now + 2.4);
  }

  /** A breath of air on each inhale: a low sine swelling and fading, barely there. */
  function breath(inSeconds) {
    if (!started || muted) return;
    const now = context.currentTime;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.05, now + inSeconds * 0.7);
    gain.gain.linearRampToValueAtTime(0, now + inSeconds);
    gain.connect(master);
    const osc = context.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 220;
    osc.connect(gain);
    osc.start(now);
    osc.stop(now + inSeconds + 0.1);
  }

  function toggleMute() {
    muted = !muted;
    if (started) {
      master.gain.setTargetAtTime(muted ? 0 : 0.9, context.currentTime, 0.3);
    }
    return muted;
  }

  return { begin, setDusk, chime, breath, toggleMute, isMuted: () => muted };
}
