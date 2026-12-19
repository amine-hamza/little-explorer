// Tiny sound effects generated on the fly (no audio files needed).
import { store } from './store.js';

let ctx = null;
function ac() {
  if (!ctx) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    ctx = new C();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, start, dur, type = 'sine', vol = 0.18) {
  const c = ac();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.value = freq;
  const t0 = c.currentTime + start;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(c.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}

export const sfx = {
  unlock() { ac(); },
  tap() { if (store.settings.sound) tone(660, 0, 0.08, 'triangle', 0.1); },
  good() { if (store.settings.sound) [523, 659, 784].forEach((f, i) => tone(f, i * 0.09, 0.22, 'triangle')); },
  soft() { if (store.settings.sound) tone(220, 0, 0.25, 'sine', 0.12); },
  flip() { if (store.settings.sound) tone(880, 0, 0.06, 'square', 0.05); },
  win() { if (store.settings.sound) [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, i * 0.12, 0.3, 'triangle')); },
};
