// Synthesised sound effects, made with the Web Audio API — no audio files,
// so the game loads nothing over the network. Every effect is a short burst
// of an oscillator or filtered noise, shaped by a gain envelope.

let ctx = null;
let muted = false;

function audioCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

// A short tone that slides from one frequency to another.
function tone(freqFrom, freqTo, duration, type, volume) {
  if (muted) return;
  const ac = audioCtx();
  if (!ac) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, ac.currentTime);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), ac.currentTime + duration);
  gain.gain.setValueAtTime(volume, ac.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + duration);
  osc.connect(gain).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + duration + 0.02);
}

// A burst of filtered noise (a thud, a whoosh, a crackle).
function noise(duration, filterFreq, volume, type = 'lowpass') {
  if (muted) return;
  const ac = audioCtx();
  if (!ac) return;
  const len = Math.max(1, Math.floor(ac.sampleRate * duration));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = filterFreq;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(volume, ac.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + duration);
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start();
}

export const sfx = {
  // A light punch: a low thud with a snap on top.
  jab() {
    noise(0.09, 900, 0.5);
    tone(220, 90, 0.09, 'square', 0.18);
  },
  // A heavy blow: a deeper thud and a longer whoosh.
  heavy() {
    noise(0.16, 500, 0.7);
    tone(160, 55, 0.16, 'square', 0.25);
  },
  // A projectile leaving the hand: air rushing past.
  special() {
    noise(0.22, 2400, 0.35, 'bandpass');
    tone(520, 940, 0.2, 'sine', 0.14);
  },
  // A blocked hit: a metallic clink.
  block() {
    tone(1180, 880, 0.08, 'triangle', 0.22);
    tone(1760, 1320, 0.06, 'sine', 0.1);
  },
  // A jump: a quick rising blip.
  jump() {
    tone(300, 520, 0.1, 'sine', 0.1);
  },
  // The round bell: two clear rings.
  bell() {
    tone(880, 880, 0.35, 'sine', 0.25);
    setTimeout(() => tone(880, 880, 0.4, 'sine', 0.2), 180);
  },
  // A knockout: a deep boom that falls away.
  ko() {
    noise(0.5, 220, 0.9);
    tone(110, 28, 0.5, 'sine', 0.4);
  },
  // The match winner's fanfare: three rising notes.
  fanfare() {
    const notes = [523, 659, 784];
    notes.forEach((f, i) => setTimeout(() => tone(f, f, 0.22, 'triangle', 0.2), i * 130));
  },
};
