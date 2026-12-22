// 📖 القرآن الكريم — Quran memorization module (Juz Amma + Al-Fatiha), 100% Arabic.
// Screens: path of surahs (Al-Fatiha, then An-Nas → An-Naba) · surah reader/player · verse-by-verse practice
// Audio: Sheikh Mahmoud Khalil Al-Husary, Al-Mushaf Al-Muallim (everyayah.com), one file per verse,
// kept on the device after the first play so it also works offline.
import { applyDir } from '../../core/i18n.js';

const BASE = new URL('./', import.meta.url).href;
const AUDIO_BASE = 'https://everyayah.com/data/Husary_Muallim_128kbps/';
const AUDIO_CACHE = 'quran-audio-husary-muallim';
const PALETTE = ['#2a9d8f', '#e76f51', '#3A86FF', '#9b5de5', '#f4a261', '#00b4d8', '#ef476f', '#06a77d', '#f15bb5', '#4361ee', '#fb8500', '#7cb518'];

let C, DATA, state;
let token = 0;
let mic = null;        // microphone voice-activity detector (created on demand)

const pad3 = n => String(n).padStart(3, '0');
const arNum = n => String(n);   // numbers shown with English (Western) digits
const audioUrl = (s, a) => AUDIO_BASE + pad3(s) + pad3(a) + '.mp3';
const colorOf = i => PALETTE[i % PALETTE.length];
const say = text => C.speak(text, { lang: 'ar-SA' });
// Surah names with diacritics, for correct pronunciation by the voice
const SPOKEN = { 1: 'الفَاتِحَة', 114: 'النَّاس', 113: 'الفَلَق', 112: 'الإِخْلَاص', 111: 'المَسَد', 110: 'النَّصْر', 109: 'الكَافِرُون', 108: 'الكَوْثَر', 107: 'المَاعُون', 106: 'قُرَيْش', 105: 'الفِيل', 104: 'الهُمَزَة', 103: 'العَصْر', 102: 'التَّكَاثُر', 101: 'القَارِعَة', 100: 'العَادِيَات', 99: 'الزَّلْزَلَة', 98: 'البَيِّنَة', 97: 'القَدْر', 96: 'العَلَق', 95: 'التِّين', 94: 'الشَّرْح', 93: 'الضُّحَى', 92: 'اللَّيْل', 91: 'الشَّمْس', 90: 'البَلَد', 89: 'الفَجْر', 88: 'الغَاشِيَة', 87: 'الأَعْلَى', 86: 'الطَّارِق', 85: 'البُرُوج', 84: 'الانْشِقَاق', 83: 'المُطَفِّفِين', 82: 'الانْفِطَار', 81: 'التَّكْوِير', 80: 'عَبَسَ', 79: 'النَّازِعَات', 78: 'النَّبَأ' };
const sayName = s => say('سُورَةُ ' + (SPOKEN[s.n] || s.name));

export async function init(core) {
  C = core;
  DATA = await fetch(BASE + 'data/quran.json').then(r => r.json());
  loadState();
  if (!document.getElementById('quran-font')) {
    const st = document.createElement('style');
    st.id = 'quran-font';
    st.textContent = `@font-face{font-family:"Amiri Quran";src:url("${BASE}fonts/amiri-quran.woff2") format("woff2");font-display:block}`;
    document.head.append(st);
  }
}

function loadState() {
  state = C.moduleState('quran', { st: {}, listen: {}, mv: {}, opts: { mode: 'button', reps: 1, rabt: true }, cele: [] });
  state.opts = Object.assign({ mode: 'button', reps: 1, rabt: true, speed: 1, sens: 'high' }, state.opts);
  state.cele = state.cele || [];
  state.mv = state.mv || {};      // memorized verses: { surah: [verse indexes] }
  // older versions only had a status per surah: an approved surah = all its verses memorized
  for (const su of DATA.surahs) if (state.st[su.n] === 2 && !state.mv[su.n]) state.mv[su.n] = su.verses.map((_, i) => i);
}
export function onReset() { loadState(); }

export function stop() {
  token++;
  stopAudio();
  pauseAudio(false);
  if (mic) { mic.stop(); mic = null; }
  const v = document.getElementById('view');
  if (v) { v.removeAttribute('dir'); v.removeAttribute('lang'); }
  applyDir();
}

// ---------- Audio (Web Audio: silences trimmed, verses chained without gaps) ----------
// Each Al-Husary verse file ends with 2.5–4 s of silence: we detect the recited part and play only that.
// 114:6 (end of the Quran) also contains «صدق الله العظيم» after a pause: it is cut.
const GAP = 0.3;            // natural pause kept between two verses (seconds)
let actx = null;            // AudioContext
let current = null;         // currently playing source
const decoded = new Map();  // key 'S:A' -> {buf, start, end}  (small LRU)
const pending = new Map();

function ctx() {
  if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
  return actx;
}
/** Call synchronously inside a tap (iPad needs a user gesture to start sound). */
function unlockPlayer() {
  const c = ctx();
  if (c.state === 'suspended') c.resume();
  try { const b = c.createBuffer(1, 1, 22050); const src = c.createBufferSource(); src.buffer = b; src.connect(c.destination); src.start(0); } catch (e) { /* ignore */ }
  if (speed() !== 1 && !melActive) { const m = getMel(); try { m.src = SILENT; const pr = m.play(); if (pr && pr.catch) pr.catch(() => {}); } catch (e) { /* ignore */ } }
}
function stopAudio() {
  if (current) { try { current.onended = null; current.stop(); } catch (e) { /* already stopped */ } current = null; }
  if (melActive) melActive.stop();
}
// Faster reading (×1.25, ×1.5) uses an <audio> element, which keeps the sheikh's natural voice pitch.
const SILENT = 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYwLjE2LjEwMAAAAAAAAAAAAAAA//NwwAAAAAAAAAAAAEluZm8AAAAPAAAABAAAAlgAenp6enp6enp6enp6enp6enp6enp6enp6pqampqampqampqampqampqampqampqamptPT09PT09PT09PT09PT09PT09PT09PT09P/////////////////////////////////AAAAAExhdmM2MC4zMQAAAAAAAAAAAAAAACQCcQAAAAAAAAJY+/rsqgAAAAAAAAAAAAAAAAD/80DEAAAAA0gAAAAATEFNRTMuMTAwVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zQsRbAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zQMSkAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NCxKMAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV';
let mel = null, melActive = null;
function getMel() { if (!mel) { mel = new Audio(); mel.preload = 'auto'; } return mel; }
const speed = () => Number(state && state.opts.speed) || 1;
let paused = false;
function pauseAudio(on) {
  paused = on;
  if (melActive && mel) { if (on) mel.pause(); else { const pr = mel.play(); if (pr && pr.catch) pr.catch(() => {}); } }
  const c = actx;
  if (!c) return;
  if (on && c.state === 'running') c.suspend().catch(() => {});
  if (!on && c.state === 'suspended') c.resume().catch(() => {});
}

async function verseBytes(s, a) {
  const url = audioUrl(s, a);
  const cache = await caches.open(AUDIO_CACHE).catch(() => null);
  let res = cache && await cache.match(url);
  if (!res) {
    res = await fetch(url, { mode: 'cors' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    if (cache) await cache.put(url, res.clone()).catch(() => {});
  }
  return res.arrayBuffer();
}

/** Finds where the recitation starts and ends (energy above a threshold). */
function speechBounds(buf, s, a) {
  const d = buf.getChannelData(0), sr = buf.sampleRate, win = Math.round(sr * 0.05);
  const rms = [];
  for (let i = 0; i + win <= d.length; i += win) {
    let sum = 0;
    for (let j = i; j < i + win; j += 2) sum += d[j] * d[j];
    rms.push(Math.sqrt(sum / (win / 2)));
  }
  const max = Math.max(...rms, 1e-6), thr = max * 0.05;
  const segs = [];
  let cur = null;
  rms.forEach((v, k) => {
    const t = k * 0.05;
    if (v > thr) { if (!cur) cur = [t, t]; cur[1] = t + 0.05; }
    else if (cur && t - cur[1] > 0.4) { segs.push(cur); cur = null; }
  });
  if (cur) segs.push(cur);
  if (!segs.length) return { start: 0, end: buf.duration, cut: buf.duration * 0.4 };
  let last = segs[segs.length - 1];
  if (s === 114 && a === 6 && segs.length >= 2) last = segs[0]; // drop «صدق الله العظيم»
  const start = Math.max(0, segs[0][0] - 0.08), end = Math.min(buf.duration, last[1] + 0.25);
  // «أَكْمِلْ» mode: find a short dip of energy (a break between two words) early in the verse (first word or two)
  const len = end - start, k0 = Math.round((start + Math.max(0.5, len * 0.15)) / 0.05), k1 = Math.round((start + len * 0.5) / 0.05);
  const low = max * 0.12;
  let cut = null;
  for (let k = k0; k < Math.min(k1, rms.length - 2); k++) {
    if (rms[k] < low && rms[k + 1] < low) { cut = (k + 1) * 0.05; break; }
  }
  if (cut === null) {
    // no clear break: take the quietest moment in the first half
    let best = null;
    for (let k = k0; k < Math.min(k1, rms.length); k++) if (best === null || rms[k] < rms[best]) best = k;
    cut = best !== null ? best * 0.05 + 0.05 : start + len * 0.25;
  }
  return { start, end, cut: Math.min(end, Math.max(start + 0.5, cut)) };
}

function loadVerse(s, a) {
  const key = s + ':' + a;
  if (decoded.has(key)) { const v = decoded.get(key); decoded.delete(key); decoded.set(key, v); return Promise.resolve(v); }
  if (pending.has(key)) return pending.get(key);
  const pr = (async () => {
    const bytes = await verseBytes(s, a);
    const url = URL.createObjectURL(new Blob([bytes.slice(0)], { type: 'audio/mpeg' }));
    const buf = await new Promise((res, rej) => ctx().decodeAudioData(bytes, res, rej));
    const v = Object.assign({ buf, url }, speechBounds(buf, s, a));
    decoded.set(key, v);
    while (decoded.size > 24) { const k = decoded.keys().next().value; URL.revokeObjectURL(decoded.get(k).url); decoded.delete(k); }
    return v;
  })().finally(() => pending.delete(key));
  pending.set(key, pr);
  return pr;
}
function prefetch(list) { list.forEach(([s, a]) => loadVerse(s, a).catch(() => {})); }

/** Plays one verse (or only its beginning with part='start'). Resolves 'ok' | 'cancel' | 'error'. */
const lastDur = {};
async function playVerse(s, a, my, part) {
  let v;
  try { v = await loadVerse(s, a); } catch (e) { return my === token ? 'error' : 'cancel'; }
  if (my !== token) return 'cancel';
  const c = ctx();
  if (c.state === 'suspended' && !paused) { try { await c.resume(); } catch (e) { /* ignore */ } }
  stopAudio();
  const endAt = part === 'start' ? v.cut : v.end;
  const len = Math.max(0.2, endAt - v.start);
  lastDur[s + ':' + a] = Math.max(0.2, v.end - v.start);   // full recited length (used for the child's time)
  if (speed() !== 1) return playWithElement(v, endAt, part, my, speed());
  return new Promise(resolve => {
    const src = c.createBufferSource();
    src.buffer = v.buf;
    const g = c.createGain();
    src.connect(g).connect(c.destination);
    if (part === 'start') {   // soft fade at the cut so it does not sound chopped
      const t = c.currentTime;
      g.gain.setValueAtTime(1, t + Math.max(0, len - 0.25));
      g.gain.linearRampToValueAtTime(0.001, t + len);
    }
    let settled = false, elapsed = 0;
    const done = r => { if (!settled) { settled = true; clearInterval(iv); resolve(my === token ? r : 'cancel'); } };
    src.onended = () => { if (current === src) current = null; done('ok'); };
    const iv = setInterval(() => { if (!paused) elapsed += 0.25; if (elapsed > len + 2) done('ok'); }, 250); // safety net
    current = src;
    try { src.start(0, v.start, len); } catch (e) { done('error'); }
  });
}
function playWithElement(v, endAt, part, my, rate) {
  const m = getMel();
  return new Promise(async resolve => {
    let settled = false, raf = 0, iv = 0;
    const done = r => {
      if (settled) return;
      settled = true;
      cancelAnimationFrame(raf); clearInterval(iv);
      melActive = null;
      try { m.pause(); } catch (e) { /* ignore */ }
      m.onended = m.onerror = null;
      resolve(my === token ? r : 'cancel');
    };
    melActive = { stop: () => done('cancel') };
    m.onerror = () => done('error');
    if (m.src !== v.url) {
      m.src = v.url;
      await new Promise(r => { if (m.readyState >= 1) return r(); m.onloadedmetadata = () => r(); setTimeout(r, 3000); });
    }
    if (settled) return;
    m.preservesPitch = true; m.webkitPreservesPitch = true; m.mozPreservesPitch = true;
    m.defaultPlaybackRate = rate; m.playbackRate = rate;
    m.volume = 1;
    try { m.currentTime = v.start; } catch (e) { /* ignore */ }
    let elapsed = 0;
    iv = setInterval(() => { if (!paused) elapsed += 0.25; if (elapsed > (endAt - v.start) / rate + 3) done('ok'); }, 250); // safety net
    const tick = () => {
      if (settled) return;
      if (m.currentTime >= endAt - 0.03) return done('ok');
      if (part === 'start') m.volume = Math.max(0, Math.min(1, (endAt - m.currentTime) / 0.25));
      raf = requestAnimationFrame(tick);
    };
    m.onended = () => done('ok');
    if (!paused) { const pr = m.play(); if (pr && pr.catch) pr.catch(e => { if (e && e.name !== 'AbortError') done('error'); }); }
    raf = requestAnimationFrame(tick);
  });
}
const verseDuration = (s, a) => lastDur[s + ':' + a] || 4;
const gap = () => C.sleep(GAP * 1000);

// ---------- Microphone: detects when the child starts and stops speaking ----------
// Sensitivity (parent corner): how much louder than the background noise the child must speak.
const MIC_SENS = { high: [1.5, 0.0015], medium: [2.2, 0.003], low: [3, 0.006] };
const micSens = () => MIC_SENS[(state && state.opts.sens) || 'high'] || MIC_SENS.high;
class VoiceDetector {
  // Echo cancellation / noise suppression switch phones to "call" mode (earpiece, quiet sound): turned off.
  // The microphone is only open during the child's turn, so the sheikh's voice is never picked up.
  async open() {
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    } catch (e) { this.stream = null; return false; }
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = this.ctx || new AC();
    if (this.ctx.state === 'suspended') await this.ctx.resume().catch(() => {});
    this.src = this.ctx.createMediaStreamSource(this.stream);
    this.an = this.ctx.createAnalyser();
    this.an.fftSize = 1024;
    this.src.connect(this.an);
    this.buf = new Float32Array(this.an.fftSize);
    return true;
  }
  async start() { return this.stream ? true : this.open(); }
  /** Releases the microphone between turns so the phone goes back to normal (loud speaker) sound. */
  pause() {
    if (this.stream) this.stream.getTracks().forEach(t => t.stop());
    if (this.src) try { this.src.disconnect(); } catch (e) { /* ignore */ }
    this.stream = this.src = null;
  }
  async resume() { return this.stream ? true : this.open(); }
  level() {
    this.an.getFloatTimeDomainData(this.buf);
    let sum = 0;
    for (const v of this.buf) sum += v * v;
    return Math.sqrt(sum / this.buf.length);
  }
  /** Resolves 'done' after speech followed by ~1.2 s of silence, 'silent' after 8 s with no speech, 'cancel' if stopped. */
  async listen(isAlive, onLevel) {
    if (!this.an) return 'cancel';
    const t0 = performance.now();
    let floor = null, spoke = false, aboveSince = 0, quietSince = 0;
    return new Promise(resolve => {
      const tick = () => {
        if (!isAlive() || !this.stream) return resolve('cancel');
        const now = performance.now(), lv = this.level();
        const [factor, minimum] = micSens();
        // adaptive background-noise level: follows the quiet moments only (not the child's voice)
        if (floor === null || lv < floor) floor = lv;
        else if (lv < floor * factor) floor = floor * 0.99 + lv * 0.01;
        if (now - t0 < 300) return requestAnimationFrame(tick);
        const thr = Math.max(floor * factor, minimum);
        onLevel && onLevel(Math.min(1, lv / (thr * 3)));
        if (lv > thr) {
          quietSince = 0;
          if (!aboveSince) aboveSince = now;
          if (now - aboveSince > 120) spoke = true;
        } else {
          aboveSince = 0;
          if (spoke && !quietSince) quietSince = now;
          if (spoke && now - quietSince > 900) return resolve('done');
        }
        if (!spoke && now - t0 > 8000) return resolve('silent');
        if (now - t0 > 90000) return resolve('done');
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }
  stop() {
    this.pause();
    if (this.ctx) this.ctx.close().catch(() => {});
    this.ctx = this.an = null;
  }
}

// ---------- Router ----------
export async function render(path, root) {
  token++;
  stopAudio();
  pauseAudio(false);
  if (mic) { mic.stop(); mic = null; }
  document.documentElement.dir = 'rtl';
  document.documentElement.lang = 'ar';
  root.setAttribute('dir', 'rtl');
  root.setAttribute('lang', 'ar');
  const [screen, arg] = path;
  if (screen === 'surah') {
    const s = DATA.surahs.find(x => x.n === Number(arg));
    if (s) return surahScreen(root, s);
  }
  return pathScreen(root);
}

const el = (...a) => C.el(...a);

// ---------- Memorized verses (marked by the parent) ----------
const memList = n => state.mv[n] || [];
const isMem = (n, i) => memList(n).includes(i);
const memFraction = s => memList(s.n).length / s.verses.length;
/** Keeps the surah status in line with its memorized verses. */
function syncStatus(s) {
  const k = memList(s.n).length;
  const before = state.st[s.n] || 0;
  if (k === s.verses.length) {
    state.st[s.n] = 2;
    if (before !== 2 && !state.cele.includes(s.n)) state.cele.push(s.n);
  } else {
    if (before === 2) state.st[s.n] = 1;
    if (k > 0 && !state.st[s.n]) state.st[s.n] = 1;
    state.cele = state.cele.filter(x => x !== s.n);
  }
}
function setMem(s, indexes) {
  state.mv[s.n] = [...new Set(indexes)].sort((a, b) => a - b);
  if (!state.mv[s.n].length) delete state.mv[s.n];
  syncStatus(s);
  C.save();
}

// ---------- Path (home) ----------
function nextToLearn() {
  return DATA.surahs.find(s => state.st[s.n] !== 2) || null;
}

function pathScreen(root) {
  C.setBack('#/');
  const next = nextToLearn();
  const memorized = DATA.surahs.filter(s => state.st[s.n] === 2).length;
  const nodes = DATA.surahs.map((s, i) => {
    const status = state.st[s.n] || 0;
    const celebrate = state.cele.includes(s.n);
    const node = el('button.q-node' + (status === 2 ? '.done' : '') + (next && next.n === s.n ? '.next' : '') + (celebrate ? '.cele' : ''), {
      type: 'button',
      'data-n': s.n,
      style: { '--c': colorOf(i), '--s': Math.sin(i * 0.85).toFixed(3), '--p': (status === 2 ? 1 : memFraction(s)).toFixed(3) },
      onclick: () => { C.sfx.tap(); C.go('#/quran/surah/' + s.n); },
    },
      el('span.q-ring'),
      el('span.q-circle', el('span.q-num', arNum(s.n))),
      status === 2 ? el('span.q-badge', '✅') : null,
      status === 2 ? el('span.q-crown', '👑') : null,
      el('span.q-name', s.name));
    return node;
  });
  root.append(el('div.q-path-wrap',
    el('div.q-head', el('span.q-moon', '🌙'), el('span.q-title', 'رِحْلَةُ الحِفْظ'), el('span.q-score', { dir: 'ltr' }, '✅ ' + memorized + ' / ' + DATA.surahs.length)),
    el('div.q-path', nodes)));
  C.prompt(null, false);
  const target = root.querySelector('.q-node.next') || root.querySelector('.q-node');
  setTimeout(() => target && target.scrollIntoView({ block: 'center', behavior: 'smooth' }), 150);
  if (state.cele.length) {
    setTimeout(() => { C.confetti(['💚', '✅', '👑', '✨']); C.sfx.win(); say('مَا شَاءَ اللهُ! أَحْسَنْتَ!'); }, 600);
    state.cele = [];
    C.save();
  }
}

// ---------- Surah screen ----------
function surahScreen(root, s) {
  C.setBack('#/quran');
  const idx = DATA.surahs.indexOf(s);
  const color = colorOf(idx);
  const hasBasmala = s.n !== 1 && s.n !== 9;

  const verseEls = s.verses.map((v, i) => el('span.q-v' + (isMem(s.n, i) ? '.mem' : ''), { 'data-i': i },
    el('span.q-vt', v), ' ', el('span.q-vn', '﴿' + arNum(i + 1) + '﴾'), ' '));
  const basmala = hasBasmala ? el('div.q-basmala', 'بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ') : null;
  const text = el('div.q-text', verseEls);
  const page = el('div.q-page', el('div.q-surah-title', 'سُورَةُ ' + s.name), basmala, text);
  const turn = el('div.q-turn', { hidden: true });
  const big = (cls, ic, lb, aria) => el('button.q-btn.' + cls, { type: 'button', 'aria-label': aria }, el('span.q-ic', ic), el('span.q-lb', lb));
  const btnListen = big('listen', '▶', 'اِسْتَمِعْ', 'استمع');
  const btnPractice = big('practice', '🔁', 'آيَةً آيَةً', 'آية آية');
  const btnHint = big('hint', '🧩', 'أَكْمِلْ', 'أكمل');
  const ctl = (cls, ic, aria) => el('button.q-ctl.' + cls, { type: 'button', 'aria-label': aria, hidden: true }, ic);
  const btnBack = ctl('back', '⏮', 'الآية السابقة');
  const btnPause = ctl('pause', '⏸', 'إيقاف مؤقت');
  const btnStop = ctl('stop', '⏹', 'قف');
  const bar = el('div.q-bar', btnListen, btnPractice, btnHint, btnBack, btnPause, btnStop);
  const toast = el('div.q-toast', { hidden: true }, el('span', '📶'), el('span', '❌'), el('span.q-toast-t', 'تَعَذَّرَ تَشْغِيلُ الصَّوْتِ'));
  root.append(el('div.q-surah', { style: { '--c': color } }, page, turn, bar, toast));
  C.prompt(null, false);
  sayName(s);
  page.querySelector('.q-surah-title').addEventListener('click', () => { if (!playing) sayName(s); });

  let run = 0;            // id of the current playback run
  let playing = false;    // a recitation is running (verse taps are ignored until ⏹)
  let kind = null;        // 'listen' | 'practice' | 'hint' | 'preview'
  let curIndex = 0;       // verse being worked on
  let startFrom = null;   // verse chosen by tapping it while idle
  let liveToken = token;
  const isLive = r => r === run && liveToken === token && document.body.contains(page);

  const highlight = (i, cls = 'on') => {
    verseEls.forEach((e, j) => {
      e.classList.toggle('on', j === i && cls === 'on');
      e.classList.toggle('turn', j === i && cls === 'turn');
      e.classList.toggle('hintv', j === i && cls === 'hint');
    });
    if (basmala) basmala.classList.toggle('on', i === -1);
    const target = i === -1 ? basmala : verseEls[i];
    if (target) target.scrollIntoView({ block: 'center', behavior: 'smooth' });
  };
  const clear = () => { verseEls.forEach(e => e.classList.remove('on', 'turn', 'link', 'hintv')); basmala && basmala.classList.remove('on'); };
  const markStart = i => verseEls.forEach((e, j) => e.classList.toggle('start', j === i));
  const setPaused = on => {
    pauseAudio(on);
    btnPause.textContent = on ? '▶' : '⏸';
    btnPause.classList.toggle('on', on);
    page.classList.toggle('paused', on);
  };
  let ctlReadyAt = 0;
  const ctlReady = () => Date.now() >= ctlReadyAt;
  const setPlaying = (on, k) => {
    if (on && !playing) ctlReadyAt = Date.now() + 700;
    playing = on;
    kind = on ? k : null;
    [btnListen, btnPractice, btnHint].forEach(b => { b.hidden = on; });
    btnStop.hidden = !on;
    btnPause.hidden = !on || k === 'preview';
    btnBack.hidden = !on || k === 'preview';
    if (!on) setPaused(false);
  };
  const stopAll = () => {
    run++; token++; liveToken = token;
    stopAudio(); setPaused(false);
    turn.hidden = true; setPlaying(false); clear();
    if (mic) { mic.stop(); mic = null; }
  };
  const fail = () => { stopAll(); toast.hidden = false; C.sfx.soft(); setTimeout(() => { toast.hidden = true; }, 4000); };
  /** After each step: stop if the run ended / failed; wait while paused. Returns true if the loop must stop. */
  const halt = async (res, r) => {
    if (res === 'error' && r === run) { fail(); return true; }
    if (res !== 'ok' || !isLive(r)) return true;
    while (paused && isLive(r)) await C.sleep(150);
    return !isLive(r);
  };
  const pauseGap = async r => { await gap(); while (paused && isLive(r)) await C.sleep(150); return !isLive(r); };
  const finishRun = (praise) => {
    turn.hidden = true;
    if (mic) mic.pause();
    clear();
    setPlaying(false);
    startFrom = null;
    markStart(null);
    state.listen[s.n] = (state.listen[s.n] || 0) + 1;
    if (!state.st[s.n]) state.st[s.n] = 1;
    C.save();
    C.confetti(['🌙', '✨', '💚', '📖']);
    if (praise === 'big') { C.sfx.win(); say('مَا شَاءَ اللهُ! أَحْسَنْتَ!'); } else say('أَحْسَنْتَ!');
  };

  btnStop.onclick = () => { if (!ctlReady()) return; C.sfx.tap(); stopAll(); };
  btnPause.onclick = () => { if (!ctlReady()) return; C.sfx.tap(); if (!paused) unlockPlayer(); setPaused(!paused); };
  btnBack.onclick = () => {
    if (!ctlReady()) return;
    ctlReadyAt = Date.now() + 500;
    C.sfx.tap();
    unlockPlayer();
    const target = Math.max(0, curIndex - 1);
    const k = kind;
    stopAudio();
    turn.hidden = true;
    clear();
    setPaused(false);
    start(k, target, true);
  };

  // Tap a verse: ignored while a recitation is playing (use ⏹ first).
  // When idle: the verse is chosen as the starting point (📍) and played once.
  text.addEventListener('click', async e => {
    const v = e.target.closest('.q-v');
    if (!v) return;
    if (playing) { btnStop.classList.remove('wobble'); void btnStop.offsetWidth; btnStop.classList.add('wobble'); return; }
    const i = Number(v.dataset.i);
    startFrom = i;
    markStart(i);
    unlockPlayer();
    const r = ++run;
    setPlaying(true, 'preview');
    highlight(i);
    const res = await playVerse(s.n, i + 1, token);
    if (res === 'error' && r === run) return fail();
    if (r === run) { clear(); setPlaying(false); }
  });

  function start(k, at, noBasmala) {
    if (k === 'listen') return runListen(at, noBasmala);
    if (k === 'practice') return runPractice(at, noBasmala);
    if (k === 'hint') return runHint(at, noBasmala);
  }
  btnListen.onclick = () => { unlockPlayer(); C.sfx.tap(); runListen(startFrom || 0); };
  btnPractice.onclick = () => { unlockPlayer(); C.sfx.tap(); runPractice(startFrom || 0); };
  btnHint.onclick = () => { unlockPlayer(); C.sfx.tap(); runHint(startFrom || 0); };

  async function prepareMic(r, forHint) {
    if (!forHint && state.opts.mode !== 'mic') return true;
    mic = mic || new VoiceDetector();
    const ok = await mic.start();          // asks permission once
    if (!ok) { mic = null; if (!forHint) { state.opts.mode = 'button'; C.save(); } }
    else mic.pause();                      // only open during the child's turn (keeps loud speaker sound)
    return r === run;
  }
  async function basmalaFirst(at, r) {
    if (at !== 0 || !hasBasmala) return false;
    highlight(-1);
    if (await halt(await playVerse(1, 1, token), r)) return true;
    return pauseGap(r);
  }

  // ▶ Listen to the whole surah (from the chosen verse), verse highlighted as it is recited
  async function runListen(at, noBasmala) {
    const r = ++run;
    setPlaying(true, 'listen');
    curIndex = at;
    if (!noBasmala && await basmalaFirst(at, r)) return;
    for (let i = at; i < s.verses.length; i++) {
      curIndex = i;
      prefetch([[s.n, i + 2], [s.n, i + 3]].filter(x => x[1] <= s.verses.length));
      highlight(i);
      if (await halt(await playVerse(s.n, i + 1, token), r)) return;
      if (i < s.verses.length - 1 && await pauseGap(r)) return;
    }
    finishRun('small');
  }

  // 🔁 Verse by verse: the sheikh recites, then it is the child's turn
  async function runPractice(at, noBasmala) {
    const r = ++run;
    setPlaying(true, 'practice');
    curIndex = at;
    if (!state.st[s.n]) { state.st[s.n] = 1; C.save(); }
    const { reps, rabt } = state.opts;
    if (!(await prepareMic(r))) return;
    if (!noBasmala && await basmalaFirst(at, r)) return;
    for (let i = at; i < s.verses.length; i++) {
      curIndex = i;
      let again = true, replayedForSilence = false;
      while (again) {
        again = false;
        for (let k = 0; k < reps; k++) {
          prefetch([[s.n, i + 2], [s.n, i + 3]].filter(x => x[1] <= s.verses.length));
          highlight(i);
          if (await halt(await playVerse(s.n, i + 1, token), r)) return;
          if (k < reps - 1 && await pauseGap(r)) return;
        }
        highlight(i, 'turn');
        const res = await childTurn(r, verseDuration(s.n, i + 1), !replayedForSilence, 'دَوْرُكَ');
        if (res === 'cancel' || !isLive(r)) return;
        if (res === 'silent') { replayedForSilence = true; again = true; }
        if (res === 'again') again = true;
      }
      // «الربط»: link with the previous verses (up to the last 4), then the child repeats the block
      if (rabt && i > 0) {
        const from = Math.max(0, i - 3);
        for (let j = from; j <= i; j++) {
          highlight(j);
          verseEls[j].classList.add('link');
          if (await halt(await playVerse(s.n, j + 1, token), r)) return;
          if (j < i && await pauseGap(r)) return;
        }
        verseEls.forEach(e => e.classList.remove('link'));
        for (let j = from; j <= i; j++) verseEls[j].classList.add('turn');
        let total = 0;
        for (let j = from; j <= i; j++) total += lastDur[s.n + ':' + (j + 1)] || 5;
        const res = await childTurn(r, total, true, 'دَوْرُكَ');
        verseEls.forEach(e => e.classList.remove('turn'));
        if (res === 'cancel' || !isLive(r)) return;
      }
    }
    finishRun('big');
  }

  // 🧩 Complete the verse: the sheikh recites only the beginning, the child continues, then next verse.
  async function runHint(at, noBasmala) {
    const r = ++run;
    setPlaying(true, 'hint');
    curIndex = at;
    if (!state.st[s.n]) { state.st[s.n] = 1; C.save(); }
    if (!(await prepareMic(r, true))) return;
    if (!noBasmala && await basmalaFirst(at, r)) return;
    for (let i = at; i < s.verses.length; i++) {
      curIndex = i;
      let again = true, replayedForSilence = false;
      while (again) {
        again = false;
        prefetch([[s.n, i + 2]].filter(x => x[1] <= s.verses.length));
        highlight(i, 'hint');
        if (await halt(await playVerse(s.n, i + 1, token, 'start'), r)) return;
        const full = verseDuration(s.n, i + 1);
        highlight(i, 'turn');
        const res = await childTurn(r, full, !replayedForSilence, 'أَكْمِلْ');
        if (res === 'cancel' || !isLive(r)) return;
        if (res === 'silent') { replayedForSilence = true; again = true; }
        if (res === 'again') again = true;
      }
      // the child has completed the verse: straight on to the next one
      if (i < s.verses.length - 1 && await pauseGap(r)) return;
    }
    finishRun('big');
  }

  /** The child's turn: waits according to the chosen mode. Resolves 'next' | 'again' | 'silent' | 'cancel'. */
  function childTurn(r, seconds, allowSilentReplay, labelText) {
    const mode = kind === 'hint' && mic ? 'mic' : state.opts.mode;
    turn.hidden = false;
    return new Promise(async resolve => {
      const finish = v => { turn.hidden = true; resolve(v); };
      const btnNext = el('button.q-next', { type: 'button', 'aria-label': 'التالي', onclick: () => { C.sfx.tap(); finish('next'); } }, '◀');
      const btnAgain = el('button.q-again', { type: 'button', 'aria-label': 'أعد', onclick: () => { C.sfx.tap(); unlockPlayer(); finish('again'); } }, '🔁');
      const face = el('div.q-turn-face', el('span.q-kid', '🧒'), el('span.q-mic', '🎤'));
      const label = el('div.q-turn-lb', labelText);
      if (mode === 'auto') {
        const wait = Math.max(2.5, seconds * 1.15 + 1);
        const ring = el('div.q-count', { style: { animationDuration: wait + 's' } });
        turn.replaceChildren(face, label, ring, el('div.q-turn-btns', btnAgain));
        let elapsed = 0;
        const tick = () => {
          if (!isLive(r)) return finish('cancel');
          if (turn.hidden) return;            // finished by a button
          ring.style.animationPlayState = paused ? 'paused' : 'running';
          if (!paused) elapsed += 100;
          if (elapsed >= wait * 1000) return finish('next');
          setTimeout(tick, 100);
        };
        tick();
      } else if (mode === 'mic' && mic) {
        const meter = el('div.q-meter', el('span'));
        turn.replaceChildren(face, label, meter, el('div.q-turn-btns', btnAgain, btnNext));
        if (!(await mic.resume())) { meter.remove(); return; }   // no mic: buttons only
        const stillHere = () => isLive(r) && !turn.hidden;
        const level = lv => { meter.firstChild.style.transform = `scaleX(${0.1 + lv * 0.9})`; };
        let warned = false;
        while (stillHere()) {
          if (paused) {                       // ⏸ : microphone off until resumed
            if (mic) mic.pause();
            while (paused && stillHere()) await C.sleep(150);
            if (!stillHere()) break;
            if (!mic || !(await mic.resume())) break;
            continue;
          }
          if (!mic) break;
          const res = await mic.listen(() => stillHere() && !paused, level);
          if (paused) continue;
          if (!stillHere() || res === 'cancel') break;
          if (res === 'done') { if (mic) mic.pause(); return finish('next'); }
          if (allowSilentReplay) { if (mic) mic.pause(); return finish('silent'); }
          if (!warned) { warned = true; label.classList.add('pulse'); }
        }
        if (mic) mic.pause();
        if (!isLive(r)) finish('cancel');
      } else {
        turn.replaceChildren(face, label, el('div.q-turn-btns', btnAgain, btnNext));
      }
    });
  }
}

// ---------- Parent panel ----------
export function parentPanel(box, core, { reset }) {
  const open = new Set();
  const draw = () => {
    box.replaceChildren(el('h3', '📖 القرآن الكريم — Coran'));
    const done = DATA.surahs.filter(s => state.st[s.n] === 2).length;
    const verses = DATA.surahs.reduce((a, s) => a + memList(s.n).length, 0);
    const total = DATA.surahs.reduce((a, s) => a + s.verses.length, 0);
    box.append(el('p', `Sourates mémorisées : ${done} / ${DATA.surahs.length} · Versets mémorisés : ${verses} / ${total}`));

    const opt = (key, value, text) => el('button.p-btn' + (state.opts[key] === value ? '.on' : ''), {
      type: 'button', onclick: () => { state.opts[key] = value; C.save(); draw(); },
    }, text);
    box.append(
      el('div.q-p-row', el('b', 'Passage au verset suivant / الانتقال للآية التالية : '),
        opt('mode', 'button', '◀ Bouton / زر'), opt('mode', 'auto', '⏱ Automatique / تلقائي'), opt('mode', 'mic', '🎤 Micro / الميكروفون')),
      el('div.q-p-row', el('b', 'Répétitions du cheikh / التكرار : '), ...[1, 2, 3, 5].map(n => opt('reps', n, '×' + n))),
      el('div.q-p-row', el('b', 'الربط (relier les versets) : '), opt('rabt', true, 'Activé / مفعّل'), opt('rabt', false, 'Désactivé / معطّل')),
      el('div.q-p-row', el('b', 'Vitesse de lecture / سرعة التلاوة : '), ...[1, 1.25, 1.5].map(v => opt('speed', v, '×' + v))),
      el('div.q-p-row', el('b', 'Sensibilité du micro / حساسية الميكروفون : '),
        opt('sens', 'high', '🔊 Haute (voix douce)'), opt('sens', 'medium', 'Moyenne'), opt('sens', 'low', 'Basse (pièce bruyante)')),
      el('p.hint', 'Modes pour l’enfant : ▶ écouter la sourate · 🔁 verset par verset (répéter après le cheikh) · 🧩 «أَكْمِلْ» : le cheikh récite le début du verset, l’enfant continue ; dès qu’il s’arrête de parler, on passe au verset suivant (le micro est utilisé automatiquement dans ce mode). Touchez un verset (à l’arrêt) pour commencer à partir de ce verset 📍.'),
      el('h4.q-p-sub', '✅ Mémorisation (par verset) — touchez ▾ pour cocher les versets mémorisés'),
    );

    const list = el('div.q-p-list');
    DATA.surahs.forEach(s => {
      const mem = memList(s.n);
      const cur = state.st[s.n] || 0;
      const seg = [[0, 'لم يبدأ'], [1, 'قيد الحفظ'], [2, 'حُفظت ✅']].map(([v, t]) => el('button.q-p-seg' + (cur === v ? '.on.s' + v : ''), {
        type: 'button',
        onclick: () => {
          if (v === 2) setMem(s, s.verses.map((_, i) => i));
          else if (v === 0) { setMem(s, []); state.st[s.n] = 0; C.save(); }
          else { state.st[s.n] = 1; if (memList(s.n).length === s.verses.length) setMem(s, []); state.st[s.n] = 1; C.save(); }
          draw();
        },
      }, t));
      const toggle = el('button.q-p-open', { type: 'button', onclick: () => { open.has(s.n) ? open.delete(s.n) : open.add(s.n); draw(); } },
        (open.has(s.n) ? '▴ ' : '▾ ') + mem.length + '/' + s.verses.length);
      const item = el('div.q-p-item', el('span.q-p-name', s.n + ' · ' + s.name), toggle, el('span.q-p-segs', seg));
      list.append(item);
      if (open.has(s.n)) {
        const chips = s.verses.map((_, i) => el('button.q-p-chip' + (mem.includes(i) ? '.on' : ''), {
          type: 'button',
          onclick: () => { const m = new Set(memList(s.n)); m.has(i) ? m.delete(i) : m.add(i); setMem(s, [...m]); draw(); },
        }, String(i + 1)));
        list.append(el('div.q-p-verses',
          el('button.q-p-chip.all', { type: 'button', onclick: () => { setMem(s, s.verses.map((_, i) => i)); draw(); } }, 'Tous / الكل'),
          el('button.q-p-chip.none', { type: 'button', onclick: () => { setMem(s, []); draw(); } }, 'Aucun'),
          ...chips));
      }
    });
    box.append(list);

    // Offline download
    const dl = el('button.p-btn', { type: 'button' }, '⬇️ Télécharger tout l’audio pour hors-ligne / تحميل الصوت');
    const info = el('span.hint');
    dl.onclick = async () => {
      dl.disabled = true;
      const seen = new Set(), all = [];
      const add = (sn, an) => { const k = sn + ':' + an; if (!seen.has(k)) { seen.add(k); all.push([sn, an]); } };
      add(1, 1);
      DATA.surahs.forEach(s => s.verses.forEach((_, i) => add(s.n, i + 1)));
      let done = 0, fail = 0;
      const cache = await caches.open(AUDIO_CACHE);
      for (let k = 0; k < all.length; k += 4) {
        await Promise.all(all.slice(k, k + 4).map(async ([sn, an]) => {
          const url = audioUrl(sn, an);
          try {
            if (!(await cache.match(url))) {
              const res = await fetch(url, { mode: 'cors' });
              if (!res.ok) throw 0;
              await cache.put(url, res);
            }
          } catch (e) { fail++; }
          done++;
        }));
        info.textContent = ` ${done} / ${all.length}` + (fail ? ` (${fail} erreurs)` : '');
      }
      info.textContent = fail ? ` Terminé avec ${fail} erreurs — réessayez.` : ' ✅ Tout est disponible hors-ligne.';
      dl.disabled = false;
    };
    box.append(el('div.q-p-row', dl, info));
    box.append(el('p.hint', 'Audio : Cheikh Mahmoud Khalil Al-Husary, المصحف المعلم (everyayah.com). Chaque verset écouté reste sur l’appareil.'));
    box.append(el('button.p-btn.red', {
      type: 'button',
      onclick: () => { if (confirm('Réinitialiser le Coran (statuts, versets mémorisés et écoutes) ?')) { reset(); draw(); } },
    }, 'Réinitialiser le Coran / إعادة تعيين'));
  };
  draw();
}

export const _test = { get state() { return state; }, DATA: () => DATA, audioUrl, loadVerse };
