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
let player = null;     // the single <audio> element (reused: needed on iPad)
let mic = null;        // microphone voice-activity detector (created on demand)
const urls = new Map();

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

// ---------- Audio ----------
function getPlayer() {
  if (!player) {
    player = new Audio();
    player.preload = 'auto';
  }
  return player;
}
const SILENT = 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYwLjE2LjEwMAAAAAAAAAAAAAAA//NwwAAAAAAAAAAAAEluZm8AAAAPAAAABAAAAlgAenp6enp6enp6enp6enp6enp6enp6enp6pqampqampqampqampqampqampqampqamptPT09PT09PT09PT09PT09PT09PT09PT09P/////////////////////////////////AAAAAExhdmM2MC4zMQAAAAAAAAAAAAAAACQCcQAAAAAAAAJY+/rsqgAAAAAAAAAAAAAAAAD/80DEAAAAA0gAAAAATEFNRTMuMTAwVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zQsRbAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zQMSkAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NCxKMAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV';
/** Call synchronously inside a tap: lets later play() calls start after downloads (needed on iPad). */
function unlockPlayer() {
  const p = getPlayer();
  try { p.src = SILENT; const pr = p.play(); if (pr && pr.catch) pr.catch(() => {}); } catch (e) { /* ignore */ }
}
function stopAudio() {
  if (player) { player.pause(); player.onended = null; player.onerror = null; }
}

/** Returns a playable URL for a verse: from the device cache, else downloaded once and kept. */
async function verseSrc(s, a) {
  const url = audioUrl(s, a);
  if (urls.has(url)) return urls.get(url);
  try {
    const cache = await caches.open(AUDIO_CACHE);
    let res = await cache.match(url);
    if (!res) {
      res = await fetch(url, { mode: 'cors' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      await cache.put(url, res.clone());
    }
    const obj = URL.createObjectURL(await res.blob());
    urls.set(url, obj);
    return obj;
  } catch (e) {
    return url; // fall back to streaming
  }
}
function prefetch(list) { list.forEach(([s, a]) => verseSrc(s, a)); }

/** Plays one verse. Resolves 'ok' when it ended, 'cancel' if interrupted, 'error' if the audio could not play. */
const lastDur = {};
async function playVerse(s, a, my) {
  const p = getPlayer();
  const src = await verseSrc(s, a);
  if (my !== token) return 'cancel';
  return new Promise(resolve => {
    stopAudio();
    let settled = false;
    const done = v => { if (!settled) { settled = true; resolve(my === token ? v : 'cancel'); } };
    p.src = src;
    p.onended = () => { if (isFinite(p.duration)) lastDur[s + ':' + a] = p.duration; done('ok'); };
    p.onerror = () => done('error');
    const pr = p.play();
    if (pr && pr.catch) pr.catch(err => done(err && err.name === 'AbortError' ? 'cancel' : 'error'));
  });
}
const verseDuration = () => (player && isFinite(player.duration) ? player.duration : 5);

// ---------- Microphone: detects when the child starts and stops speaking ----------
class VoiceDetector {
  async start() {
    if (this.stream) return true;
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    } catch (e) { return false; }
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AC();
    const src = this.ctx.createMediaStreamSource(this.stream);
    this.an = this.ctx.createAnalyser();
    this.an.fftSize = 1024;
    src.connect(this.an);
    this.buf = new Float32Array(this.an.fftSize);
    return true;
  }
  level() {
    this.an.getFloatTimeDomainData(this.buf);
    let sum = 0;
    for (const v of this.buf) sum += v * v;
    return Math.sqrt(sum / this.buf.length);
  }
  /** Resolves 'done' after speech followed by ~1.2 s of silence, 'silent' if nothing heard, 'cancel' if stopped. */
  async listen(isAlive, onLevel) {
    if (this.ctx.state === 'suspended') await this.ctx.resume();
    const t0 = performance.now();
    let floor = 0, n = 0, spoke = false, aboveSince = 0, quietSince = 0;
    return new Promise(resolve => {
      const tick = () => {
        if (!isAlive()) return resolve('cancel');
        const now = performance.now(), lv = this.level();
        if (now - t0 < 350) { floor += lv; n++; return requestAnimationFrame(tick); }
        const base = floor / Math.max(1, n);
        const thr = Math.max(base * 2.5, 0.015);
        onLevel && onLevel(Math.min(1, lv / (thr * 3)));
        if (lv > thr) {
          quietSince = 0;
          if (!aboveSince) aboveSince = now;
          if (now - aboveSince > 180) spoke = true;
        } else {
          aboveSince = 0;
          if (spoke && !quietSince) quietSince = now;
          if (spoke && now - quietSince > 1200) return resolve('done');
        }
        if (!spoke && now - t0 > 8000) return resolve('silent');
        if (now - t0 > 60000) return resolve('done');
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }
  stop() {
    this.stream && this.stream.getTracks().forEach(t => t.stop());
    this.ctx && this.ctx.close();
    this.stream = this.ctx = null;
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
  const stopAll = () => { run++; token++; stopAudio(); turn.hidden = true; setPlaying(false); clear(); rebind(); if (mic) { mic.stop(); mic = null; } };
  const fail = () => { stopAll(); toast.hidden = false; C.sfx.soft(); setTimeout(() => { toast.hidden = true; }, 4000); };
  /** Handles a play result inside a loop: returns true if the loop must stop. */
  const halt = (res, r) => { if (res === 'error' && r === run) { fail(); return true; } return res !== 'ok' || !isLive(r); };
  // after stop, token changed: refresh "alive" closures by re-binding to a new token value
  let liveToken = token;
  const rebind = () => { liveToken = token; };
  const isLive = r => r === run && liveToken === token && alive2();
  function alive2() { return document.body.contains(page); }

  btnStop.onclick = () => { C.sfx.tap(); stopAll(); };

  // Tap a verse → play just that verse
  text.addEventListener('click', async e => {
    const v = e.target.closest('.q-v');
    if (!v) return;
    const i = Number(v.dataset.i);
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
    }
    clear();
    setPlaying(false);
    state.listen[s.n] = (state.listen[s.n] || 0) + 1;
    if (!state.st[s.n]) state.st[s.n] = 1;
    C.save();
    C.addStars(1, btnListen);
    C.confetti(['⭐', '✨', '🌙']);
    say('أحسنت!');
  };

  // 🔁 Verse by verse: the sheikh recites, then it is the child's turn
  btnPractice.onclick = async () => {
    unlockPlayer();
    C.sfx.tap();
    const r = ++run;
    setPlaying(true);
    if (!state.st[s.n]) { state.st[s.n] = 1; C.save(); }
    const { reps, mode, rabt } = state.opts;
    if (mode === 'mic') {
      mic = mic || new VoiceDetector();
      const ok = await mic.start();
      if (!ok) { state.opts.mode = 'button'; C.save(); }
    }
    if (hasBasmala) {
      highlight(-1);
      if (halt(await playVerse(1, 1, token), r)) return;
    }
    for (let i = 0; i < s.verses.length; i++) {
      // 1) the sheikh recites the verse (repeated `reps` times)
      let again = true, replayedForSilence = false;
      while (again) {
        again = false;
        for (let k = 0; k < reps; k++) {
          if (i + 2 <= s.verses.length) prefetch([[s.n, i + 2]]);
          highlight(i);
          if (halt(await playVerse(s.n, i + 1, token), r)) return;
          if (k < reps - 1) await C.sleep(500);
        }
        // 2) child's turn
        highlight(i, 'turn');
        const res = await childTurn(r, verseDuration(), !replayedForSilence);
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
    clear();
    setPlaying(false);
    state.listen[s.n] = (state.listen[s.n] || 0) + 1;
    C.save();
    C.addStars(2, btnPractice);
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
        const ring = el('div.q-count', { style: { animationDuration: Math.max(3, seconds * 1.5 + 1) + 's' } });
        turn.replaceChildren(face, label, ring, el('div.q-turn-btns', btnAgain), btnStopTurn);
        const ms = Math.max(3, seconds * 1.5 + 1) * 1000;
        const t0 = Date.now();
        const wait = () => {
          if (!isLive(r)) return finish('cancel');
          if (turn.hidden) return; // already finished by a button
          if (Date.now() - t0 >= ms) return finish('next');
          setTimeout(wait, 150);
        };
        wait();
      } else if (mode === 'mic' && mic && mic.stream) {
        const meter = el('div.q-meter', el('span'));
        turn.replaceChildren(face, label, meter, el('div.q-turn-btns', btnAgain, btnNext), btnStopTurn);
        const res = await mic.listen(() => isLive(r) && !turn.hidden, lv => { meter.firstChild.style.transform = `scaleX(${0.1 + lv * 0.9})`; });
        if (turn.hidden) return;
        if (res === 'cancel') return finish('cancel');
        if (res === 'done') return finish('next');
        // silence: replay the verse once, then wait for a tap
        if (allowSilentReplay) return finish('silent');
        label.classList.add('pulse');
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
