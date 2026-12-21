// Procedural WebAudio sounds for The Ninth Bell Archive — no audio files.
// Bells are inharmonic partials, locks are clicks and thunks, the keypad
// chirps. Everything is created lazily after the first user gesture.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = Boolean(value); }
export function isMuted() { return muted; }

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, { type = 'sine', dur = 0.2, gain = 0.12, delay = 0, slideTo = null } = {}) {
  const ac = ensure();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.008);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise({ dur = 0.12, gain = 0.08, delay = 0, lowpass = 1200 } = {}) {
  const ac = ensure();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const amp = ac.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

// A struck bell: fundamental plus the inharmonic partials that make it bell-like.
export function bell(index = 0, big = false) {
  const base = [523.25, 587.33, 659.25, 783.99][index % 4] * (big ? 0.5 : 1);
  const dur = big ? 3.2 : 1.8;
  for (const [mult, gain] of [[1, 0.16], [2.02, 0.09], [2.74, 0.06], [3.76, 0.035], [5.4, 0.018]]) {
    tone(base * mult, { dur: dur / mult ** 0.4, gain });
  }
  noise({ dur: 0.03, gain: 0.05, lowpass: 4000 });
}

export function click() { noise({ dur: 0.04, gain: 0.06, lowpass: 3000 }); tone(1400, { dur: 0.05, gain: 0.03 }); }
export function pickup() { tone(880, { dur: 0.12, gain: 0.07 }); tone(1318, { dur: 0.16, gain: 0.06, delay: 0.07 }); }
export function combine() { tone(660, { dur: 0.1, gain: 0.07 }); tone(990, { dur: 0.18, gain: 0.07, delay: 0.08 }); }
export function unlock() {
  noise({ dur: 0.08, gain: 0.1, lowpass: 900 });
  tone(392, { dur: 0.14, gain: 0.08, delay: 0.06 });
  tone(587, { dur: 0.22, gain: 0.08, delay: 0.14 });
}
export function denied() { tone(160, { type: 'square', dur: 0.18, gain: 0.05 }); tone(147, { type: 'square', dur: 0.22, gain: 0.05, delay: 0.12 }); }
export function keypadBeep() { tone(1046, { dur: 0.07, gain: 0.05 }); }
export function dialTick() { noise({ dur: 0.03, gain: 0.07, lowpass: 2500 }); }
export function creak() { tone(110, { type: 'sawtooth', dur: 0.7, gain: 0.025, slideTo: 82 }); noise({ dur: 0.6, gain: 0.03, lowpass: 500 }); }
export function win() {
  [0, 1, 2, 3].forEach((i) => setTimeout(() => bell(i), i * 220));
  setTimeout(() => bell(0, true), 950);
}
