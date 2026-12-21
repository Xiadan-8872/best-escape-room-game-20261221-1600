// Synthesized WebAudio sounds — no assets, no network.
let ctx = null;
function ac() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.12, when = 0, slide = 0) {
  try {
    const c = ac(); const t = c.currentTime + when;
    const o = c.createOscillator(); const g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
  } catch { /* audio is decoration */ }
}
function noise(dur, gain = 0.06, when = 0, freq = 800) {
  try {
    const c = ac(); const t = c.currentTime + when;
    const buf = c.createBuffer(1, c.sampleRate * dur, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const src = c.createBufferSource(); src.buffer = buf;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
    const g = c.createGain(); g.gain.value = gain;
    src.connect(f).connect(g).connect(c.destination); src.start(t);
  } catch { /* ignore */ }
}
export const sfx = {
  pickup() { tone(660, 0.12, 'triangle', 0.1); tone(990, 0.16, 'triangle', 0.08, 0.07); },
  unlock() { noise(0.08, 0.1, 0, 2400); tone(196, 0.25, 'square', 0.05, 0.05); tone(392, 0.3, 'triangle', 0.1, 0.12); },
  fail() { tone(140, 0.22, 'sawtooth', 0.06, 0, -60); },
  clue() { tone(880, 0.14, 'sine', 0.07); tone(1174, 0.2, 'sine', 0.06, 0.09); },
  move() { noise(0.25, 0.05, 0, 400); },
  lever() { noise(0.06, 0.12, 0, 1600); tone(330, 0.15, 'square', 0.05, 0.04); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.5, 'triangle', 0.11, i * 0.16)); tone(262, 1.4, 'sine', 0.1, 0.7); },
  info() { tone(440, 0.08, 'sine', 0.04); },
};
