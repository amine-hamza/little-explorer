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
const arNum = n => Number(n).toLocaleString('ar-EG');
const audioUrl = (s, a) => AUDIO_BASE + pad3(s) + pad3(a) + '.mp3';
const colorOf = i => PALETTE[i % PALETTE.length];
const say = text => C.speak(text, { lang: 'ar-SA' });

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
  state = C.moduleState('quran', { st: {}, listen: {}, opts: { mode: 'button', reps: 1, rabt: true }, cele: [] });
  state.opts = Object.assign({ mode: 'button', reps: 1, rabt: true }, state.opts);
  state.cele = state.cele || [];
}
export function onReset() { loadState(); }

export function stop() {
  token++;
  stopAudio();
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
}
function stopAudio() {
  if (current) { try { current.onended = null; current.stop(); } catch (e) { /* already stopped */ } current = null; }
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
  if (!segs.length) return { start: 0, end: buf.duration };
  let last = segs[segs.length - 1];
  if (s === 114 && a === 6 && segs.length >= 2) last = segs[0]; // drop «صدق الله العظيم»
  return { start: Math.max(0, segs[0][0] - 0.08), end: Math.min(buf.duration, last[1] + 0.25) };
}

function loadVerse(s, a) {
  const key = s + ':' + a;
  if (decoded.has(key)) { const v = decoded.get(key); decoded.delete(key); decoded.set(key, v); return Promise.resolve(v); }
  if (pending.has(key)) return pending.get(key);
  const pr = (async () => {
    const bytes = await verseBytes(s, a);
    const buf = await new Promise((res, rej) => ctx().decodeAudioData(bytes, res, rej));
    const v = Object.assign({ buf }, speechBounds(buf, s, a));
    decoded.set(key, v);
    while (decoded.size > 24) decoded.delete(decoded.keys().next().value);
    return v;
  })().finally(() => pending.delete(key));
  pending.set(key, pr);
  return pr;
}
function prefetch(list) { list.forEach(([s, a]) => loadVerse(s, a).catch(() => {})); }

/** Plays one verse. Resolves 'ok' when it ended, 'cancel' if interrupted, 'error' if the audio could not play. */
const lastDur = {};
async function playVerse(s, a, my) {
  let v;
  try { v = await loadVerse(s, a); } catch (e) { return my === token ? 'error' : 'cancel'; }
  if (my !== token) return 'cancel';
  const c = ctx();
  if (c.state === 'suspended') { try { await c.resume(); } catch (e) { /* ignore */ } }
  stopAudio();
  const len = Math.max(0.2, v.end - v.start);
  lastDur[s + ':' + a] = len;
  return new Promise(resolve => {
    const src = c.createBufferSource();
    src.buffer = v.buf;
    src.connect(c.destination);
    let settled = false;
    const done = r => { if (!settled) { settled = true; clearTimeout(guard); resolve(my === token ? r : 'cancel'); } };
    src.onended = () => { if (current === src) current = null; done('ok'); };
    const guard = setTimeout(() => done('ok'), (len + 2) * 1000); // safety net
    current = src;
    try { src.start(0, v.start, len); } catch (e) { done('error'); }
  });
}
const verseDuration = (s, a) => lastDur[s + ':' + a] || 4;
const gap = () => C.sleep(GAP * 1000);

// ---------- Microphone: detects when the child starts and stops speaking ----------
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
        // adaptive background-noise level (follows the quietest moments)
        floor = floor === null ? lv : (lv < floor ? lv : floor * 0.995 + lv * 0.005);
        if (now - t0 < 300) return requestAnimationFrame(tick);
        const thr = Math.max(floor * 3, 0.006);
        onLevel && onLevel(Math.min(1, lv / (thr * 3)));
        if (lv > thr) {
          quietSince = 0;
          if (!aboveSince) aboveSince = now;
          if (now - aboveSince > 200) spoke = true;
        } else {
          aboveSince = 0;
          if (spoke && !quietSince) quietSince = now;
          if (spoke && now - quietSince > 1200) return resolve('done');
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
    const listens = Math.min(5, state.listen[s.n] || 0);
    const celebrate = state.cele.includes(s.n);
    const node = el('button.q-node' + (status === 2 ? '.done' : '') + (next && next.n === s.n ? '.next' : '') + (celebrate ? '.cele' : ''), {
      type: 'button',
      'data-n': s.n,
      style: { '--c': colorOf(i), '--s': Math.sin(i * 0.85).toFixed(3), '--p': (status === 2 ? 1 : listens / 5) },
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
    el('div.q-head', el('span.q-moon', '🌙'), el('span.q-title', 'رِحْلَةُ الحِفْظ'), el('span.q-score', '✅ ' + arNum(memorized) + ' / ' + arNum(DATA.surahs.length))),
    el('div.q-path', nodes)));
  C.prompt(null, false);
  // Scroll to the next surah to learn
  const target = root.querySelector('.q-node.next') || root.querySelector('.q-node');
  setTimeout(() => target && target.scrollIntoView({ block: 'center', behavior: 'smooth' }), 150);
  if (state.cele.length) {
    setTimeout(() => { C.confetti(['🌟', '✅', '👑', '✨']); C.sfx.win(); say('ما شاء الله! أحسنت!'); }, 600);
    state.cele = [];
    C.save();
  }
}

// ---------- Surah screen ----------
function surahScreen(root, s) {
  C.setBack('#/quran');
  const idx = DATA.surahs.indexOf(s);
  const color = colorOf(idx);
  const my = token;
  const alive = () => my === token;
  const hasBasmala = s.n !== 1 && s.n !== 9;

  const verseEls = s.verses.map((v, i) => el('span.q-v', { 'data-i': i },
    el('span.q-vt', v), ' ', el('span.q-vn', '﴿' + arNum(i + 1) + '﴾'), ' '));
  const basmala = hasBasmala ? el('div.q-basmala', 'بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ') : null;
  const text = el('div.q-text', verseEls);
  const page = el('div.q-page', el('div.q-surah-title', 'سُورَةُ ' + s.name), basmala, text);
  const turn = el('div.q-turn', { hidden: true });
  const btnListen = el('button.q-btn.listen', { type: 'button', 'aria-label': 'استمع' }, el('span.q-ic', '▶'), el('span.q-lb', 'اِسْتَمِعْ'));
  const btnPractice = el('button.q-btn.practice', { type: 'button', 'aria-label': 'آية آية' }, el('span.q-ic', '🔁'), el('span.q-lb', 'آيَةً آيَةً'));
  const btnStop = el('button.q-btn.stop', { type: 'button', 'aria-label': 'قف', hidden: true }, el('span.q-ic', '⏹'));
  const bar = el('div.q-bar', btnListen, btnPractice, btnStop);
  const toast = el('div.q-toast', { hidden: true }, el('span', '📶'), el('span', '❌'), el('span.q-toast-t', 'تَعَذَّرَ تَشْغِيلُ الصَّوْتِ'));
  root.append(el('div.q-surah', { style: { '--c': color } }, page, turn, bar, toast));
  C.prompt(null, false);

  let run = 0; // id of the current playback run
  const highlight = (i, cls = 'on') => {
    verseEls.forEach((e, j) => { e.classList.toggle('on', j === i && cls === 'on'); e.classList.toggle('turn', j === i && cls === 'turn'); });
    if (basmala) basmala.classList.toggle('on', i === -1);
    const target = i === -1 ? basmala : verseEls[i];
    if (target) target.scrollIntoView({ block: 'center', behavior: 'smooth' });
  };
  const clear = () => { verseEls.forEach(e => e.classList.remove('on', 'turn', 'link')); basmala && basmala.classList.remove('on'); };
  const setPlaying = on => {
    btnListen.hidden = on; btnPractice.hidden = on; btnStop.hidden = !on;
  };
  const stopAll = () => { run++; token++; practicing = false; stopAudio(); turn.hidden = true; setPlaying(false); clear(); rebind(); if (mic) { mic.stop(); mic = null; } };
  const fail = () => { stopAll(); toast.hidden = false; C.sfx.soft(); setTimeout(() => { toast.hidden = true; }, 4000); };
  /** Handles a play result inside a loop: returns true if the loop must stop. */
  const halt = (res, r) => { if (res === 'error' && r === run) { fail(); return true; } return res !== 'ok' || !isLive(r); };
  // after stop, token changed: refresh "alive" closures by re-binding to a new token value
  let liveToken = token;
  const rebind = () => { liveToken = token; };
  const isLive = r => r === run && liveToken === token && alive2();
  function alive2() { return document.body.contains(page); }

  btnStop.onclick = () => { C.sfx.tap(); stopAll(); };

  // Tap a verse → in verse-by-verse mode: continue from that verse; otherwise play just that verse
  let practicing = false;
  text.addEventListener('click', async e => {
    const v = e.target.closest('.q-v');
    if (!v) return;
    const i = Number(v.dataset.i);
    if (practicing) {
      unlockPlayer();
      C.sfx.tap();
      stopAudio();
      turn.hidden = true;
      verseEls.forEach(x => x.classList.remove('link', 'turn'));
      runPractice(i, false);
      return;
    }
    const r = ++run;
    turn.hidden = true;
    unlockPlayer();
    setPlaying(true);
    highlight(i);
    const res = await playVerse(s.n, i + 1, token);
    if (res === 'error' && r === run) return fail();
    if (r === run) { clear(); setPlaying(false); }
  });

  // ▶ Listen to the whole surah, verse highlighted as it is recited
  btnListen.onclick = async () => {
    unlockPlayer();
    C.sfx.tap();
    const r = ++run;
    setPlaying(true);
    const seq = (hasBasmala ? [[1, 1, -1]] : []).concat(s.verses.map((_, i) => [s.n, i + 1, i]));
    for (let k = 0; k < seq.length; k++) {
      const [sn, an, hi] = seq[k];
      prefetch(seq.slice(k + 1, k + 3));
      highlight(hi);
      if (halt(await playVerse(sn, an, token), r)) return;
      if (k < seq.length - 1) await gap();
    }
    clear();
    setPlaying(false);
    state.listen[s.n] = (state.listen[s.n] || 0) + 1;
    if (!state.st[s.n]) state.st[s.n] = 1;
    C.save();
    C.confetti(['⭐', '✨', '🌙']);
    say('أحسنت!');
  };

  // 🔁 Verse by verse: the sheikh recites, then it is the child's turn
  btnPractice.onclick = () => {
    unlockPlayer();
    C.sfx.tap();
    runPractice(0, true);
  };

  async function runPractice(startAt, withBasmala) {
    const r = ++run;
    practicing = true;
    setPlaying(true);
    if (!state.st[s.n]) { state.st[s.n] = 1; C.save(); }
    const { reps, mode, rabt } = state.opts;
    if (mode === 'mic') {
      mic = mic || new VoiceDetector();
      const ok = await mic.start();          // asks permission once
      if (!ok) { state.opts.mode = 'button'; C.save(); }
      else mic.pause();                      // mic is only open during the child's turn (keeps loud speaker sound)
      if (r !== run) return;
    }
    if (withBasmala && hasBasmala) {
      highlight(-1);
      if (halt(await playVerse(1, 1, token), r)) return;
      await gap();
    }
    for (let i = startAt; i < s.verses.length; i++) {
      // 1) the sheikh recites the verse (repeated `reps` times)
      let again = true, replayedForSilence = false;
      while (again) {
        again = false;
        for (let k = 0; k < reps; k++) {
          if (i + 2 <= s.verses.length) prefetch([[s.n, i + 2]]);
          if (i + 3 <= s.verses.length) prefetch([[s.n, i + 3]]);
          highlight(i);
          if (halt(await playVerse(s.n, i + 1, token), r)) return;
          if (k < reps - 1) await C.sleep(700);
        }
        // 2) child's turn
        highlight(i, 'turn');
        const res = await childTurn(r, verseDuration(s.n, i + 1), !replayedForSilence);
        if (res === 'cancel' || !isLive(r)) return;
        if (res === 'silent') { replayedForSilence = true; again = true; }
        if (res === 'again') again = true;
      }
      // 3) «الربط»: link with the previous verses (up to the last 4) then the child repeats the block
      if (rabt && i > 0) {
        const from = Math.max(0, i - 3);
        for (let j = from; j <= i; j++) {
          highlight(j);
          verseEls[j].classList.add('link');
          if (halt(await playVerse(s.n, j + 1, token), r)) return;
          if (j < i) await gap();
        }
        verseEls.forEach(e => e.classList.remove('link'));
        for (let j = from; j <= i; j++) verseEls[j].classList.add('turn');
        let total = 0;
        for (let j = from; j <= i; j++) total += lastDur[s.n + ':' + (j + 1)] || 5;
        const res = await childTurn(r, total, true);
        verseEls.forEach(e => e.classList.remove('turn'));
        if (res === 'cancel' || !isLive(r)) return;
      }
    }
    turn.hidden = true;
    practicing = false;
    if (mic) mic.pause();
    clear();
    setPlaying(false);
    state.listen[s.n] = (state.listen[s.n] || 0) + 1;
    C.save();
    C.confetti(['⭐', '🌟', '✨', '🌙']);
    C.sfx.win();
    say('ما شاء الله! أحسنت!');
  };

  /** The child's turn: waits according to the chosen mode. Resolves 'next' | 'again' | 'cancel'. */
  function childTurn(r, seconds, allowSilentReplay = true) {
    const mode = state.opts.mode;
    turn.hidden = false;
    return new Promise(async resolve => {
      const finish = v => { turn.hidden = true; resolve(v); };
      const btnNext = el('button.q-next', { type: 'button', 'aria-label': 'التالي', onclick: () => { C.sfx.tap(); finish('next'); } }, '◀');
      const btnAgain = el('button.q-again', { type: 'button', 'aria-label': 'أعد', onclick: () => { C.sfx.tap(); finish('again'); } }, '🔁');
      const face = el('div.q-turn-face', el('span.q-kid', '🧒'), el('span.q-mic', '🎤'));
      const btnStopTurn = el('button.q-stop-turn', { type: 'button', 'aria-label': 'قف', onclick: () => { C.sfx.tap(); stopAll(); } }, '⏹');
      const label = el('div.q-turn-lb', 'دَوْرُكَ');
      if (mode === 'auto') {
        const wait = Math.max(2.5, seconds * 1.15 + 1);
        const ring = el('div.q-count', { style: { animationDuration: wait + 's' } });
        turn.replaceChildren(face, label, ring, el('div.q-turn-btns', btnAgain), btnStopTurn);
        const ms = wait * 1000;
        const t0 = Date.now();
        const tick = () => {
          if (!isLive(r)) return finish('cancel');
          if (turn.hidden) return; // already finished by a button
          if (Date.now() - t0 >= ms) return finish('next');
          setTimeout(tick, 100);
        };
        tick();
      } else if (mode === 'mic' && mic) {
        const meter = el('div.q-meter', el('span'));
        turn.replaceChildren(face, label, meter, el('div.q-turn-btns', btnAgain, btnNext), btnStopTurn);
        if (!(await mic.resume())) { meter.remove(); return; }   // no mic: buttons only
        const stillHere = () => isLive(r) && !turn.hidden;
        const level = lv => { meter.firstChild.style.transform = `scaleX(${0.1 + lv * 0.9})`; };
        let warned = false;
        while (stillHere()) {
          const res = await mic.listen(stillHere, level);
          if (!stillHere() || res === 'cancel') break;
          if (res === 'done') { mic.pause(); return finish('next'); }
          // 8 s of silence: the first time the sheikh repeats the verse; after that we keep listening
          if (allowSilentReplay) { mic.pause(); return finish('silent'); }
          if (!warned) { warned = true; label.classList.add('pulse'); }
        }
        mic.pause();
        if (!isLive(r)) finish('cancel');
      } else {
        turn.replaceChildren(face, label, el('div.q-turn-btns', btnAgain, btnNext), btnStopTurn);
      }
    });
  }
}

// ---------- Parent panel ----------
export function parentPanel(box, core, { reset }) {
  const draw = () => {
    box.replaceChildren(el('h3', '📖 القرآن الكريم — Coran'));
    const done = DATA.surahs.filter(s => state.st[s.n] === 2).length;
    box.append(el('p', `Mémorisées / حُفظت : ${done} / ${DATA.surahs.length}`));

    // Options
    const opt = (label, key, value, text) => el('button.p-btn' + (state.opts[key] === value ? '.on' : ''), {
      type: 'button', onclick: () => { state.opts[key] = value; C.save(); draw(); },
    }, text || label);
    box.append(
      el('div.q-p-row', el('b', 'Passage au verset suivant / الانتقال للآية التالية : '),
        opt('', 'mode', 'button', '◀ Bouton / زر'),
        opt('', 'mode', 'auto', '⏱ Automatique / تلقائي'),
        opt('', 'mode', 'mic', '🎤 Micro / الميكروفون')),
      el('div.q-p-row', el('b', 'Répétitions du cheikh / التكرار : '),
        ...[1, 2, 3, 5].map(n => opt('', 'reps', n, '×' + n))),
      el('div.q-p-row', el('b', 'الربط (relier les versets) : '),
        opt('', 'rabt', true, 'Activé / مفعّل'), opt('', 'rabt', false, 'Désactivé / معطّل')),
    );

    // Surah statuses
    const list = el('div.q-p-list');
    DATA.surahs.forEach(s => {
      const cur = state.st[s.n] || 0;
      const seg = [[0, 'لم يبدأ'], [1, 'قيد الحفظ'], [2, 'حُفظت ✅']].map(([v, t]) => el('button.q-p-seg' + (cur === v ? '.on.s' + v : ''), {
        type: 'button',
        onclick: () => {
          state.st[s.n] = v;
          if (v === 2 && !state.cele.includes(s.n)) state.cele.push(s.n);
          if (v !== 2) state.cele = state.cele.filter(x => x !== s.n);
          C.save();
          draw();
        },
      }, t));
      list.append(el('div.q-p-item', el('span.q-p-name', arNum(s.n) + ' · ' + s.name), el('span.q-p-segs', seg)));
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
      onclick: () => { if (confirm('Réinitialiser le Coran (statuts et écoutes) ?')) { reset(); draw(); } },
    }, 'Réinitialiser le Coran / إعادة تعيين'));
  };
  draw();
}

export const _test = { get state() { return state; }, DATA: () => DATA, audioUrl };
