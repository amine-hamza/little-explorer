// 🚩 Flags of the world — first module of the learning hub.
// Screens: home · explore (world → continent → flag card) · play (adaptive quiz) · album (passport stickers)
import { addStrings, t, lang } from '../../core/i18n.js';

const BASE = new URL('./', import.meta.url).href;
const d3 = window.d3, topojson = window.topojson;

// ---------- Continents ----------
export const CONT = {
  AF: { e: '🦁', c: '#F5B700', ll: [18, 5], box: [-26, -36, 60, 38] },
  EU: { e: '🏰', c: '#3A86FF', ll: [18, 53], box: [-25, 34, 45, 71] },
  AS: { e: '🐼', c: '#FF5A5F', ll: [92, 42], box: [25, -11, 150, 56] },
  NA: { e: '🦅', c: '#2EC4B6', ll: [-102, 45], box: [-170, 7, -50, 75] },
  SA: { e: '🦜', c: '#7CB518', ll: [-60, -14], box: [-83, -56, -33, 13] },
  OC: { e: '🦘', c: '#9B5DE5', ll: [134, -25], box: [110, -48, 190, 5] },
  AN: { e: '🐧', c: '#8ecae6', ll: [20, -78] },
};
const KIDS_CONT = ['AF', 'EU', 'AS', 'NA', 'SA', 'OC'];
const CNAME = {
  en: { AF: 'Africa', EU: 'Europe', AS: 'Asia', NA: 'North America', SA: 'South America', OC: 'Oceania', AN: 'Antarctica' },
  fr: { AF: 'Afrique', EU: 'Europe', AS: 'Asie', NA: 'Amérique du Nord', SA: 'Amérique du Sud', OC: 'Océanie', AN: 'Antarctique' },
  ar: { AF: 'إِفْرِيقْيَا', EU: 'أُورُوبَّا', AS: 'آسْيَا', NA: 'أَمْرِيكَا الشَّمَالِيَّةِ', SA: 'أَمْرِيكَا الجَنُوبِيَّةِ', OC: 'أُوقْيَانُوسْيَا', AN: 'القَارَّةِ القُطْبِيَّةِ الجَنُوبِيَّةِ' },
};

addStrings({
  en: {
    fHome: 'Explore the world! Play a game! Or open your passport!',
    whereFlag: 'Find the flag of {c}!',
    whichCont: 'Where does this flag live? Tap the right continent!',
    findMap: 'Tap {c} on the map!',
    pairs: 'Find the pairs: a flag and its country!',
    thisIs: 'This is the flag of {c}.',
    isIn: '{c} is in {k}.',
    yesIn: 'Yes! {c} is in {k}.',
    newFlag: 'A new flag!',
    chooseCont: 'Choose a continent!',
    chooseFlag: 'Choose a flag!',
    antarctica: 'Nobody lives in Antarctica. Only penguins!',
    newPack: 'New flags to discover!',
    sticker: 'A new sticker for your passport!',
    album: 'Your passport! Every flag you know well gets a sticker.',
    ready: "Ready? Let's play!",
    fact: 'It is famous for {x}.',
    goodTry: "Good try! Let's play again!",
  },
  fr: {
    fHome: 'Explore le monde ! Joue avec moi ! Ou ouvre ton passeport !',
    whereFlag: 'Trouve le drapeau : {c} !',
    whichCont: 'Où vit ce drapeau ? Touche le bon continent !',
    findMap: 'Touche ce pays sur la carte : {c} !',
    pairs: 'Trouve les paires : un drapeau et son pays !',
    thisIs: 'Voici le drapeau : {c}.',
    isIn: 'Ce pays est en {k}.',
    yesIn: "Oui ! {c}, c'est en {k}.",
    newFlag: 'Un nouveau drapeau !',
    chooseCont: 'Choisis un continent !',
    chooseFlag: 'Choisis un drapeau !',
    antarctica: "Personne n'habite en Antarctique. Seulement les pingouins !",
    newPack: 'De nouveaux drapeaux à découvrir !',
    sticker: 'Un nouvel autocollant pour ton passeport !',
    album: 'Ton passeport ! Chaque drapeau que tu connais bien gagne un autocollant.',
    ready: 'Prêt ? On joue !',
    fact: 'Ce pays est célèbre pour {x}.',
    goodTry: 'Bien essayé ! On rejoue ?',
  },
  ar: {
    fHome: 'اِكْتَشِفِ العَالَمَ! هَيَّا نَلْعَبُ! أَوِ افْتَحْ جَوَازَ سَفَرِكَ!',
    whereFlag: 'أَيْنَ عَلَمُ {c}؟',
    whichCont: 'أَيْنَ يَعِيشُ هَذَا العَلَمُ؟ المَسِ القَارَّةَ الصَّحِيحَةَ!',
    findMap: 'المَسْ {c} عَلَى الخَرِيطَةِ!',
    pairs: 'جِدِ الأَزْوَاجَ: العَلَمَ وَبَلَدَهُ!',
    thisIs: 'هَذَا عَلَمُ {c}.',
    isIn: 'هَذَا البَلَدُ فِي {k}.',
    yesIn: 'نَعَمْ! {c} فِي {k}.',
    newFlag: 'عَلَمٌ جَدِيدٌ!',
    chooseCont: 'اِخْتَرْ قَارَّةً!',
    chooseFlag: 'اِخْتَرْ عَلَمًا!',
    antarctica: 'لَا أَحَدَ يَعِيشُ فِي القَارَّةِ القُطْبِيَّةِ الجَنُوبِيَّةِ، فَقَطِ البَطَارِيقُ!',
    newPack: 'أَعْلَامٌ جَدِيدَةٌ لِنَكْتَشِفَهَا!',
    sticker: 'مُلْصَقٌ جَدِيدٌ لِجَوَازِ سَفَرِكَ!',
    album: 'جَوَازُ سَفَرِكَ! كُلُّ عَلَمٍ تَعْرِفُهُ جَيِّدًا يَرْبَحُ مُلْصَقًا.',
    ready: 'هَلْ أَنْتَ مُسْتَعِدٌّ؟ هَيَّا نَلْعَبُ!',
    fact: 'هَذَا البَلَدُ مَشْهُورٌ بِ{x}.',
    goodTry: 'مُحَاوَلَةٌ جَيِّدَةٌ! هَيَّا نَلْعَبُ مَرَّةً أُخْرَى!',
    starsWon2: 'رَبِحْتَ نَجْمَتَيْنِ!',
    starsWonMany: 'رَبِحْتَ {n} نَجْمَةً!',
  },
});

// ---------- Data ----------
let C;                 // core API
let DATA = [];         // countries in learning order
let BY = {};           // code -> country
let LOOK = [];         // look-alike flag groups
let FEATURES = [];     // GeoJSON features (all territories)
let FEAT = {};         // numeric id -> feature
let FCONT = new Map(); // feature -> continent code
let state;             // persistent progress
let token = 0;         // invalidates running sessions when leaving a screen
let rerender = null;   // redraw current screen on rotation

const INTERVAL = [0, 1, 1, 2, 3, 6];   // sessions until a flag comes back, by level 0..5
const START_UNLOCKED = 12, PACK = 6, MAP_MIN_AREA = 25000;

const name = c => (lang() === 'ar' ? (c.arv || c.ar) : c[lang()]) || c.en;   // Arabic is spoken with diacritics
const kname = k => CNAME[lang()][k];
const factOf = c => (c.fx ? t('fact', { x: c.fx[lang()] || c.fx.en }) : '');
let FLAGS = {};        // code -> data URL (all flags are bundled in one file)
const flagSrc = c => FLAGS[c.c] || '';
const st = c => state.f[c.c] || (state.f[c.c] = { l: 0, d: 0, q: 0 });

export async function init(core) {
  C = core;
  const [cj, wj, fj] = await Promise.all([
    fetch(BASE + 'data/countries.json').then(r => r.json()),
    fetch(BASE + 'data/world.json').then(r => r.json()),
    fetch(BASE + 'data/flags.json').then(r => r.json()),
  ]);
  for (const [code, svg] of Object.entries(fj)) FLAGS[code] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  DATA = cj.countries;
  LOOK = cj.look;
  BY = Object.fromEntries(DATA.map(c => [c.c, c]));
  FEATURES = topojson.feature(wj, wj.objects.countries).features;
  // Countries whose shape includes other territories (Palestine): merge them into one shape
  for (const c of DATA.filter(c => c.merge)) {
    const ids = new Set([c.n, ...c.merge]);
    const geoms = wj.objects.countries.geometries.filter(g => ids.has(g.id));
    if (geoms.length) {
      const merged = { type: 'Feature', id: c.n, properties: {}, geometry: topojson.merge(wj, geoms) };
      FEATURES = FEATURES.filter(f => !ids.has(f.id)).concat(merged);
    }
  }
  const byNum = Object.fromEntries(DATA.map(c => [c.n, c]));
  for (const f of FEATURES) {
    if (f.id != null) FEAT[f.id] = f;
    FCONT.set(f, byNum[f.id] ? byNum[f.id].k : guessCont(f));
  }
  loadState();
  let rt = null;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => rerender && rerender(), 250); });
}

function loadState() {
  state = C.moduleState('flags', { u: START_UNLOCKED, f: {}, s: 0, seen: {} });
  state.seen = state.seen || {};
}
export function onReset() { loadState(); }
export function stop() { token++; rerender = null; }

function guessCont(f) {
  const id = f.id;
  const fixed = { '304': 'NA', '010': 'AN', '732': 'AF', '158': 'AS', '260': 'AN' };
  if (fixed[id]) return fixed[id];
  const [lon, lat] = d3.geoCentroid(f);
  if (lat < -60) return 'AN';
  if (lon < -30) return lat >= 10 ? 'NA' : 'SA';
  if (lon > 110 && lat < -5 || lon > 155 || lon < -150) return 'OC';
  if (lat < 36 && lon > -20 && lon < 52 && !(lon > 34 && lat > 12)) return 'AF';
  if (lat > 35 && lon < 45) return 'EU';
  return 'AS';
}

// ---------- Router ----------
export async function render(path, root) {
  token++;
  rerender = null;
  const [screen, arg] = path;
  if (!screen) return homeScreen(root);
  if (screen === 'explore' && !arg) return worldScreen(root);
  if (screen === 'explore') return continentScreen(root, arg);
  if (screen === 'card') return cardScreen(root, BY[arg]);
  if (screen === 'play') return playScreen(root);
  if (screen === 'album') return albumScreen(root);
  C.go('#/flags');
}

const el = (...a) => C.el(...a);
const flagImg = (c, cls = '') => el('img.flag' + (cls ? '.' + cls : ''), { src: flagSrc(c), alt: '', draggable: 'false' });
const label = txt => C.store.settings.showText ? el('span.f-label', txt) : null;

// ---------- Home ----------
function homeScreen(root) {
  C.setBack('#/');
  const big = (cls, icon, sub, hash) => el('button.f-big.' + cls, { type: 'button', onclick: () => { C.sfx.tap(); C.go(hash); } },
    el('span.f-big-icon', icon), el('span.f-big-sub', sub));
  const mastered = DATA.filter(c => st(c).m).length;
  root.append(el('div.f-home',
    big('explore', '🌍', KIDS_CONT.map(k => CONT[k].e).join(''), '#/flags/explore'),
    big('play', '🎯', '⭐🏆', '#/flags/play'),
    big('album', '🛂', mastered ? '🚩 × ' + mastered : '🚩', '#/flags/album'),
  ));
  C.prompt(t('fHome'));
}

// ---------- Maps ----------
function svgEl(tag, attrs = {}) {
  const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  return n;
}
function makeSvg(box) {
  const w = Math.max(200, box.clientWidth), h = Math.max(150, box.clientHeight);
  const svg = svgEl('svg', { viewBox: `0 0 ${w} ${h}`, preserveAspectRatio: 'xMidYMid meet', class: 'map' });
  box.replaceChildren(svg);
  return { svg, w, h };
}

/** World map coloured by continent, with tappable mascots. */
function drawWorld(box, { onPick, highlight } = {}) {
  const holder = el('div.world-holder');
  const bar = el('div.mascot-bar', Object.keys(CONT).map(k => el('button.mascot-btn', { type: 'button', 'data-k': k, style: { '--k': CONT[k].c } }, CONT[k].e)));
  box.classList.add('world-box');
  box.replaceChildren(holder, bar);
  const { svg, w, h } = makeSvg(holder);
  const portrait = window.innerHeight > window.innerWidth;
  const land = { type: 'FeatureCollection', features: FEATURES.filter(f => FCONT.get(f) !== 'AN') };
  const proj = d3.geoNaturalEarth1().fitExtent([[8, 8], [w - 8, h - 8]], portrait ? land : { type: 'Sphere' });
  const path = d3.geoPath(proj);
  if (portrait) svg.append(svgEl('rect', { x: 0, y: 0, width: w, height: h, class: 'ocean' }));
  else svg.append(svgEl('path', { d: path({ type: 'Sphere' }), class: 'ocean' }));
  const groups = {};
  for (const k of Object.keys(CONT)) {
    const g = svgEl('g', { class: 'cont', 'data-k': k, style: `--k:${CONT[k].c}` });
    groups[k] = g;
    svg.append(g);
  }
  for (const f of FEATURES) {
    const k = FCONT.get(f);
    groups[k].append(svgEl('path', { d: path(f) }));
  }
  const mascots = {};
  for (const k of Object.keys(CONT)) {
    if (portrait) break; // on portrait screens the big mascot buttons below the map are used instead
    const [x, y] = proj(CONT[k].ll);
    const r = Math.max(26, Math.min(w, h) * 0.075);
    const m = svgEl('g', { class: 'mascot', 'data-k': k, transform: `translate(${x},${y})`, style: `--k:${CONT[k].c}` });
    const inner = svgEl('g', { class: 'm-in' });
    inner.append(svgEl('circle', { r }));
    const tx = svgEl('text', { 'font-size': r * 1.15, dy: r * 0.4 });
    tx.textContent = CONT[k].e;
    inner.append(tx);
    m.append(inner);
    svg.append(m);
    mascots[k] = m;
  }
  if (highlight) setWorldHighlight(svg, highlight);
  if (onPick) {
    svg.addEventListener('click', e => {
      const g = e.target.closest('[data-k]');
      if (g) onPick(g.getAttribute('data-k'), mascots[g.getAttribute('data-k')]);
    });
    bar.addEventListener('click', e => {
      const b = e.target.closest('[data-k]');
      if (!b) return;
      const k = b.getAttribute('data-k');
      b.classList.remove('wobble'); void b.offsetWidth;
      onPick(k, mascots[k], b);
    });
  }
  return { svg, mascots, bar };
}
function setWorldHighlight(svg, k) {
  svg.querySelectorAll('.cont').forEach(g => g.classList.toggle('dim', g.dataset.k !== k));
  svg.querySelectorAll('.cont').forEach(g => g.classList.toggle('lit', g.dataset.k === k));
}

function contProjection(k, w, h, pad = 22) {
  const [x0, y0, x1, y1] = CONT[k].box;
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const pts = [];
  for (let i = 0; i <= 8; i++) {
    const x = x0 + (x1 - x0) * i / 8, y = y0 + (y1 - y0) * i / 8;
    pts.push([x, y0], [x, y1], [x0, y], [x1, y]);
  }
  return d3.geoAzimuthalEqualArea().rotate([-cx, -cy]).clipAngle(75)
    .fitExtent([[pad, pad], [w - pad, h - pad]], { type: 'MultiPoint', coordinates: pts });
}

/**
 * Continent map. opts: target (country), candidates (countries tappable), onTap(country, node)
 * Tiny countries get a round marker so they can be seen and tapped.
 */
function drawContinent(box, k, { target, candidates, onTap, all = false } = {}) {
  const { svg, w, h } = makeSvg(box);
  svg.style.setProperty('--k', CONT[k].c);
  const proj = contProjection(k, w, h);
  const path = d3.geoPath(proj);
  svg.append(svgEl('rect', { x: 0, y: 0, width: w, height: h, class: 'ocean' }));
  const candSet = candidates ? new Set(candidates.map(c => c.c)) : null;
  const byNum = Object.fromEntries(DATA.map(c => [c.n, c]));
  const nodes = {};
  const layer = svgEl('g');
  svg.append(layer);
  for (const f of FEATURES) {
    const c = byNum[f.id];
    const inCont = FCONT.get(f) === k;
    let cls = inCont ? 'in' : 'out';
    if (c && candSet) cls = candSet.has(c.c) ? 'in cand' : (inCont ? 'in mute' : 'out');
    if (c && target && c.c === target.c && !candSet) cls = 'target';
    const p = svgEl('path', { d: path(f) || '', class: cls });
    if (c) { p.dataset.c = c.c; nodes[c.c] = p; }
    layer.append(p);
  }
  // Round markers for small countries (or missing shapes)
  const markers = svgEl('g', { class: 'markers' });
  svg.append(markers);
  const wantMarker = c => (target && c.c === target.c && (c.area < 30000 || !FEAT[c.n]))
    || (all && c.k === k && (c.area < 3000 || !FEAT[c.n]))
    || (candSet && candSet.has(c.c) && (c.area < 30000 || !FEAT[c.n]));
  for (const c of DATA.filter(wantMarker)) {
    const p = proj([c.ll[1], c.ll[0]]);
    if (!p) continue;
    const isT = target && c.c === target.c && !candSet;
    const m = svgEl('circle', { cx: p[0], cy: p[1], r: isT ? 14 : all ? 11 : 13, class: 'marker' + (isT ? ' target' : candSet ? ' cand' : ' in') });
    m.dataset.c = c.c;
    markers.append(m);
    if (!nodes[c.c] || isT) nodes[c.c] = m;
  }
  if (target && !candSet) {
    const tp = nodes[target.c];
    if (tp) tp.parentNode.append(tp); // bring to front
  }
  // Screen-space centres of tappable countries (for forgiving taps that land just next to a shape)
  const centres = [];
  const tappable = candidates || (all ? DATA.filter(c => c.k === k) : []);
  for (const c of tappable) {
    const f = FEAT[c.n];
    let pt = null;
    if (f) {
      let geo = f;
      if (f.geometry.type === 'MultiPolygon') {
        const polys = f.geometry.coordinates.map(co => ({ type: 'Polygon', coordinates: co }));
        polys.sort((a, b) => d3.geoArea(b) - d3.geoArea(a));
        geo = polys[0];
      }
      pt = path.centroid(geo);
    }
    if (!pt || isNaN(pt[0])) pt = proj([c.ll[1], c.ll[0]]);
    if (pt) centres.push({ c, pt });
  }
  if (onTap) {
    svg.addEventListener('click', e => {
      let code = e.target.dataset && e.target.dataset.c;
      if (!code || (candSet && !candSet.has(code))) {
        const m = svg.getScreenCTM();
        if (!m) return;
        const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
        let best = null, bd = Math.min(w, h) * 0.07;
        for (const { c, pt } of centres) {
          const d = Math.hypot(pt[0] - p.x, pt[1] - p.y);
          if (d < bd) { bd = d; best = c; }
        }
        if (!best) return;
        code = best.c;
      }
      if (candSet && !candSet.has(code)) return;
      if (!candSet && all && BY[code].k !== k) return;
      onTap(BY[code], e.target);
    });
  }
  return { svg, nodes };
}

/** Silhouette of a country's main landmass (for the memory game). */
function silhouette(c) {
  const f = FEAT[c.n];
  const svg = svgEl('svg', { viewBox: '0 0 100 100', class: 'shape', style: `--k:${CONT[c.k].c}` });
  if (!f) {
    const ci = svgEl('circle', { cx: 50, cy: 50, r: 20 });
    svg.append(ci);
    return svg;
  }
  let geo = f;
  if (f.geometry.type === 'MultiPolygon') {
    const polys = f.geometry.coordinates.map(co => ({ type: 'Polygon', coordinates: co }));
    polys.sort((a, b) => d3.geoArea(b) - d3.geoArea(a));
    geo = polys[0];
  }
  const [lon, lat] = d3.geoCentroid(geo);
  const proj = d3.geoAzimuthalEqualArea().rotate([-lon, -lat]).fitExtent([[8, 8], [92, 92]], geo);
  svg.append(svgEl('path', { d: d3.geoPath(proj)(geo) }));
  return svg;
}

// ---------- Explore ----------
function worldScreen(root) {
  C.setBack('#/flags');
  const box = el('div.f-world');
  root.append(box);
  const draw = () => drawWorld(box, {
    onPick: (k, node, btn) => {
      C.sfx.tap();
      (btn || node)?.classList.add('pop');
      if (k === 'AN') { C.speak(t('antarctica')); return; }
      C.go('#/flags/explore/' + k);
    },
  });
  draw();
  rerender = draw;
  C.prompt(t('chooseCont'));
}

function continentScreen(root, k) {
  if (!CONT[k] || k === 'AN') return C.go('#/flags/explore');
  C.setBack('#/flags/explore');
  const list = DATA.filter(c => c.k === k);
  const mapBox = el('div.f-cmap');
  const grid = el('div.f-grid', list.map(c => {
    const s = st(c);
    return el('button.f-tile', { type: 'button', 'data-c': c.c, onclick: () => { C.sfx.tap(); C.go('#/flags/card/' + c.c); } },
      flagImg(c),
      s.m ? el('span.badge.star', '⭐') : !state.seen[c.c] ? el('span.badge.new', '✨') : null,
      label(name(c)));
  }));
  root.append(el('div.f-continent', { style: `--k:${CONT[k].c}` },
    el('div.f-cside', el('div.f-chead', el('span', CONT[k].e), label(kname(k))), mapBox),
    grid));
  const draw = () => drawContinent(mapBox, k, { all: true, onTap: c => { C.sfx.tap(); C.go('#/flags/card/' + c.c); } });
  draw();
  rerender = draw;
  C.prompt([kname(k) + '!', t('chooseFlag')]);
}

function cardScreen(root, c) {
  if (!c) return C.go('#/flags/explore');
  C.setBack('#/flags/explore/' + c.k);
  if (!state.seen[c.c]) { state.seen[c.c] = 1; C.save(); }
  const list = DATA.filter(x => x.k === c.k);
  const i = list.indexOf(c);
  const prev = list[(i - 1 + list.length) % list.length], next = list[(i + 1) % list.length];
  const mapBox = el('div.f-card-map');
  const say = () => C.speak([t('thisIs', { c: name(c) }), t('isIn', { c: name(c), k: kname(c.k) }), factOf(c)]);
  const flag = el('button.f-card-flag', { type: 'button', onclick: () => { C.sfx.tap(); flag.classList.remove('pop'); void flag.offsetWidth; flag.classList.add('pop'); C.speak(name(c)); } }, flagImg(c));
  root.append(el('div.f-card', { style: `--k:${CONT[c.k].c}` },
    el('button.f-nav.prev', { type: 'button', 'aria-label': 'previous', onclick: () => { C.sfx.tap(); C.go('#/flags/card/' + prev.c); } }, '◀'),
    el('div.f-card-main',
      flag,
      label(name(c)),
      c.h ? el('button.f-hints', { type: 'button', 'aria-label': 'fact', onclick: e => { C.sfx.tap(); e.currentTarget.classList.remove('pop'); void e.currentTarget.offsetWidth; e.currentTarget.classList.add('pop'); C.speak(factOf(c)); } }, splitEmoji(c.h).map(e => el('span', e))) : null,
      C.store.settings.showText && c.fx ? el('div.f-fact', factOf(c)) : null,
    ),
    el('div.f-card-side',
      el('div.f-card-cont', el('span', CONT[c.k].e), label(kname(c.k))),
      mapBox),
    el('button.f-nav.next', { type: 'button', 'aria-label': 'next', onclick: () => { C.sfx.tap(); C.go('#/flags/card/' + next.c); } }, '▶'),
  ));
  const draw = () => drawContinent(mapBox, c.k, { target: c });
  draw();
  rerender = draw;
  mapBox.addEventListener('click', () => C.speak(t('isIn', { c: name(c), k: kname(c.k) })));
  C.prompt([t('thisIs', { c: name(c) }), t('isIn', { c: name(c), k: kname(c.k) }), factOf(c)], false);
  say();
}

function splitEmoji(s) {
  if (window.Intl && Intl.Segmenter) return [...new Intl.Segmenter().segment(s)].map(x => x.segment).filter(x => x.trim());
  return Array.from(s).filter(x => x.trim() && !/[\u200d\ufe0f]/.test(x));
}

// ---------- Adaptive engine ----------
function poolList() {
  const unlocked = DATA.slice(0, state.u);
  const extra = DATA.slice(state.u).filter(c => state.seen[c.c]);
  return unlocked.concat(extra);
}
const canMap = c => c.area >= MAP_MIN_AREA && !!FEAT[c.n];
const unlockedB = () => DATA.filter(c => st(c).l >= 2).length >= 6;
const unlockedD = () => DATA.filter(c => st(c).l >= 3).length >= 6;

/** Pick 5 flags for a session: a few new ones, then those that are due, weakest first. */
export function compose(n = 5, S = state.s + 1) {
  const pool = poolList();
  const known = pool.filter(c => st(c).q > 0);
  const fresh = pool.filter(c => !(st(c).q > 0));
  const learning = known.filter(c => st(c).l < 3).length;
  const maxNew = known.length === 0 ? 3 : learning < 5 ? 2 : learning < 9 ? 1 : 0;
  const picks = fresh.slice(0, maxNew);
  const add = (arr, limit = n) => { for (const c of arr) if (picks.length < limit && !picks.includes(c)) picks.push(c); };
  // Reserve up to 2 slots for flags close to their sticker (level 3–4), so harder games and stickers keep coming.
  const nearlyThere = known.filter(c => st(c).l >= 3 && st(c).l < 5).sort((a, b) => st(a).d - st(b).d || st(b).l - st(a).l);
  add(nearlyThere.filter(c => st(c).d <= S), picks.length + 2);
  if (!picks.some(c => st(c).l >= 3)) add(nearlyThere, picks.length + 1);
  add(known.filter(c => st(c).d <= S).sort((a, b) => st(a).l - st(b).l || st(a).d - st(b).d));
  add(C.shuffle(known).sort((a, b) => st(a).l - st(b).l));
  if (picks.length < n && maxNew === 0) add(fresh.slice(0, 1));
  const base = picks.slice();
  for (let i = 0; picks.length < n && base.length; i++) picks.push(base[i % base.length]); // repeat to reinforce
  const isNew = new Set(fresh.filter(c => picks.includes(c)).map(c => c.c));
  // keep new flags early so they are met before being repeated
  const news = picks.filter((c, i) => isNew.has(c.c) && picks.indexOf(c) === i);
  const rest = C.shuffle(picks.filter((c, i) => !(isNew.has(c.c) && picks.indexOf(c) === i)));
  const ordered = [];
  while (news.length || rest.length) {
    if (news.length) ordered.push(news.shift());
    if (rest.length) ordered.push(rest.shift());
  }
  return ordered;
}

function chooseType(c, last) {
  const l = st(c).l;
  if (l <= 1) return 'A';
  const opts = ['A'];
  if (unlockedB()) opts.push('B', 'B');
  if (l >= 3 && canMap(c)) opts.push('C', 'C', 'C');
  const filtered = opts.filter(o => o !== last);
  const pickFrom = filtered.length ? filtered : opts;
  return pickFrom[Math.floor(Math.random() * pickFrom.length)];
}

function record(c, result, S = state.s) {
  const s = st(c);
  s.q = (s.q || 0) + 1;
  if (result === 'first') s.l = Math.min(5, s.l + 1);
  else if (result === 'wrong') s.l = Math.max(0, s.l - 1);
  s.d = S + (result === 'first' ? INTERVAL[s.l] : 1);
  let sticker = false;
  if (s.l >= 5 && !s.m) { s.m = 1; sticker = true; }
  C.save();
  return sticker;
}

function checkUnlock() {
  const pool = DATA.slice(0, state.u);
  const good = pool.filter(c => st(c).l >= 3).length;
  const consolidating = DATA.filter(c => st(c).l >= 3 && st(c).l < 5).length;
  if (state.u < DATA.length && good >= Math.ceil(pool.length * 0.75) && consolidating <= 10) {
    const before = state.u;
    state.u = Math.min(DATA.length, state.u + PACK);
    C.save();
    return DATA.slice(before, state.u);
  }
  return [];
}

function distractors(c, k, lvl) {
  const out = [];
  const push = x => { if (x && x.c !== c.c && !out.includes(x) && out.length < k) out.push(x); };
  if (lvl >= 3) {
    const g = LOOK.find(g => g.includes(c.c));
    if (g) C.shuffle(g).forEach(code => push(BY[code]));
  }
  const pool = poolList();
  let cands;
  if (lvl <= 1) cands = DATA.slice(0, 60).filter(x => x.k !== c.k);
  else if (lvl === 2) cands = pool.length > 8 ? pool : DATA.slice(0, 60);
  else cands = DATA.filter(x => x.k === c.k);
  C.shuffle(cands).forEach(push);
  C.shuffle(DATA).forEach(push);
  return out;
}

// ---------- Play ----------
function playScreen(root) {
  C.setBack('#/flags');
  const my = token;
  const alive = () => my === token;
  const dots = el('div.f-dots');
  const stage = el('div.f-stage');
  root.append(el('div.f-play', dots, stage));
  runSession(stage, dots, alive);
}

async function runSession(stage, dots, alive) {
  const S = state.s + 1;     // committed only when the session is finished
  const picks = compose(5, S);
  const pool0 = poolList().filter(c => st(c).q > 0).map(c => c.c);
  const seenBefore = new Set(pool0);
  const plan = [];
  let last = null;
  for (const c of picks) {
    const isNew = !seenBefore.has(c.c);
    seenBefore.add(c.c);
    const type = isNew ? 'A' : chooseType(c, last);
    last = type;
    plan.push({ c, type, isNew });
  }
  const withPairs = unlockedD() && S % 3 === 0;
  dots.replaceChildren(...plan.map(() => el('span.dot')), ...(withPairs ? [el('span.dot.bonus')] : []));
  let stars = 0;
  const stickers = [];
  await C.prompt(t('ready'));
  if (!alive()) return;

  for (let i = 0; i < plan.length; i++) {
    const q = plan[i];
    dots.children[i].classList.add('now');
    if (q.isNew) {
      await introCard(stage, q.c);
      if (!alive()) return;
    }
    const level = st(q.c).l;
    const res = await (q.type === 'A' ? gameFindFlag(stage, q.c, level)
      : q.type === 'B' ? gameContinent(stage, q.c)
      : gameMap(stage, q.c, level));
    if (!alive()) return;
    const sticker = record(q.c, res, S);
    if (sticker) stickers.push(q.c);
    dots.children[i].classList.remove('now');
    dots.children[i].classList.add(res === 'first' ? 'win' : 'done');
    if (res === 'first') { stars++; C.addStars(1, dots.children[i]); }
    await C.sleep(900);
    if (!alive()) return;
  }
  if (withPairs) {
    const bonus = dots.lastChild;
    bonus.classList.add('now');
    await gamePairs(stage);
    if (!alive()) return;
    bonus.classList.remove('now');
    bonus.classList.add('win');
    stars += 2;
    C.addStars(2, bonus);
    await C.sleep(800);
  }
  if (!alive()) return;
  state.s = S;
  C.save();
  const unlocked = checkUnlock();
  await endScreen(stage, stars, stickers, unlocked, alive);
}

function introCard(stage, c) {
  return new Promise(resolve => {
    const mapBox = el('div.f-intro-map');
    const go = el('button.f-go', { type: 'button', 'aria-label': 'continue', onclick: () => { C.sfx.tap(); resolve(); } }, '▶');
    stage.replaceChildren(el('div.f-intro', { style: `--k:${CONT[c.k].c}` },
      el('div.f-intro-new', '✨'),
      el('button.f-card-flag', { type: 'button', onclick: () => C.speak(name(c)) }, flagImg(c)),
      el('div.f-intro-side', el('div.f-card-cont', el('span', CONT[c.k].e)), mapBox),
      go));
    drawContinent(mapBox, c.k, { target: c });
    state.seen[c.c] = 1;
    C.prompt([t('newFlag'), t('thisIs', { c: name(c) }), t('isIn', { c: name(c), k: kname(c.k) })])
      .then(() => go.classList.add('ready'));
  });
}

/**
 * Shared answer logic: first wrong → wobble and try again; second wrong (or only one option left) → show the answer.
 * Repeated taps on the right answer, or on an option already tried, are ignored (little fingers double-tap).
 */
function answerFlow({ isRight, onRight, onWrong, reveal, remaining, keyOf = x => x }) {
  let tries = 0, phase = 'ask';           // ask → done | revealing → waiting → done
  const tried = new Set();
  return new Promise(resolve => {
    const handle = async (choice, node) => {
      if (phase === 'done') return;
      if (phase === 'revealing' || phase === 'waiting') {
        if (isRight(choice)) { phase = 'done'; C.sfx.tap(); resolve('wrong'); }
        return;
      }
      if (isRight(choice)) {
        phase = 'done';
        C.sfx.good();
        await onRight(choice, node, tries);
        resolve(tries === 0 ? 'first' : 'retry');
        return;
      }
      const key = keyOf(choice);
      if (tried.has(key)) return;
      tried.add(key);
      tries++;
      C.sfx.soft();
      onWrong(choice, node);
      if (tries >= 2 || remaining() <= 1) {
        phase = 'revealing';
        await reveal();
        if (phase === 'revealing') phase = 'waiting';
      } else {
        C.speak(t('tryAgain'));
      }
    };
    answerFlow.current = handle;
  });
}

// Game A — hear a country name, tap its flag
function gameFindFlag(stage, c, lvl) {
  const n = lvl <= 1 ? 2 : lvl <= 3 ? 3 : 4;
  const opts = C.shuffle([c, ...distractors(c, n - 1, lvl)]);
  const prompt = t('whereFlag', { c: name(c) });
  const grid = el('div.f-opts.n' + n);
  stage.replaceChildren(el('div.f-q',
    el('button.f-ask', { type: 'button', onclick: () => C.speak(prompt) }, el('span', '🔊'), el('span', '🚩'), el('span', '❓')),
    grid));
  const p = answerFlow({
    isRight: x => x === c,
    remaining: () => grid.querySelectorAll('.f-opt:not(.off)').length,
    onRight: async (x, node) => {
      node.classList.add('right', 'pop');
      C.confetti(['⭐', '✨']);
      await C.speak([t('bravo'), name(c)]);
    },
    onWrong: (x, node) => { node.classList.add('off', 'wobble'); },
    reveal: async () => {
      const node = grid.querySelector(`[data-c="${c.c}"]`);
      node.classList.add('hint');
      await C.speak([t('rightOne'), name(c)]);
    },
  });
  const handler = answerFlow.current;
  opts.forEach(x => grid.append(el('button.f-opt', { type: 'button', 'data-c': x.c, onclick: e => {
    const node = e.currentTarget;
    if (node.classList.contains('off')) return;
    handler(x, node);
  } }, flagImg(x))));
  C.prompt(prompt);
  return p;
}

// Game B — see a flag, tap its continent on the world map
function gameContinent(stage, c) {
  const box = el('div.f-qmap');
  stage.replaceChildren(el('div.f-q.b',
    el('div.f-qflag', flagImg(c)),
    box));
  let picked = new Set();
  const p = answerFlow({
    isRight: k => k === c.k,
    remaining: () => 7 - picked.size,
    onRight: async (k, node) => {
      setWorldHighlight(svg, k);
      node && node.classList.add('pop');
      bar.querySelector(`[data-k="${k}"]`)?.classList.add('right');
      C.confetti([CONT[k].e, '⭐']);
      await C.speak([t('bravo'), t('yesIn', { c: name(c), k: kname(k) })]);
    },
    onWrong: (k, node) => {
      picked.add(k);
      const btn = bar.querySelector(`[data-k="${k}"]`);
      if (btn) { btn.classList.remove('wobble'); void btn.offsetWidth; btn.classList.add('wobble', 'off'); }
      if (node) { node.classList.remove('wobble'); void node.getBoundingClientRect(); node.classList.add('wobble'); }
    },
    reveal: async () => {
      setWorldHighlight(svg, c.k);
      mascots[c.k]?.classList.add('hint');
      bar.querySelector(`[data-k="${c.k}"]`)?.classList.add('hint');
      await C.speak([t('rightOne'), t('isIn', { c: name(c), k: kname(c.k) })]);
    },
  });
  const handler = answerFlow.current;
  const { svg, mascots, bar } = drawWorld(box, { onPick: (k, node) => handler(k, node) });
  C.prompt(t('whichCont'));
  return p;
}

// Game C — see a flag, tap the country on its continent map
function gameMap(stage, c, lvl) {
  const n = lvl <= 3 ? 3 : lvl === 4 ? 4 : 6;
  const others = C.shuffle(DATA.filter(x => x.k === c.k && x.c !== c.c && canMap(x))).slice(0, n - 1);
  const cands = [c, ...others];
  const box = el('div.f-qmap');
  stage.replaceChildren(el('div.f-q.c', { style: `--k:${CONT[c.k].c}` },
    el('div.f-qflag', flagImg(c)),
    box));
  let off = 0;
  const p = answerFlow({
    isRight: x => x === c,
    keyOf: x => x.c,
    remaining: () => cands.length - off,
    onRight: async (x, node) => {
      nodes[c.c] && nodes[c.c].classList.add('target');
      C.confetti(['⭐', '🗺️']);
      await C.speak([t('bravo'), name(c)]);
    },
    onWrong: (x, node) => {
      off++;
      svgRoot.querySelectorAll(`[data-c="${x.c}"]`).forEach(n => n.classList.add('nope'));
    },
    reveal: async () => {
      nodes[c.c] && nodes[c.c].classList.add('hint');
      await C.speak([t('rightOne'), name(c)]);
    },
  });
  const handler = answerFlow.current;
  const { nodes, svg: svgRoot } = drawContinent(box, c.k, {
    candidates: cands,
    onTap: (x, node) => handler(x, node),
  });
  C.prompt(t('findMap', { c: name(c) }));
  return p;
}

// Game D — memory pairs: flag ↔ country shape
function gamePairs(stage) {
  return new Promise(resolve => {
    const good = C.shuffle(DATA.filter(c => st(c).l >= 3 && FEAT[c.n] && c.area > 1000));
    const nPairs = good.length >= 12 ? 4 : 3;
    const chosen = good.slice(0, nPairs);
    const cards = C.shuffle(chosen.flatMap(c => [{ c, kind: 'flag' }, { c, kind: 'shape' }]));
    const grid = el('div.f-pairs.p' + nPairs);
    let open = [], matched = 0, busy = false;
    for (const card of cards) {
      const node = el('button.f-mem', { type: 'button', style: `--k:${CONT[card.c.k].c}` },
        el('div.f-mem-in',
          el('div.f-mem-back', '❓'),
          el('div.f-mem-face', card.kind === 'flag' ? flagImg(card.c) : silhouette(card.c))));
      node.addEventListener('click', async () => {
        if (busy || node.classList.contains('open')) return;
        C.sfx.flip();
        node.classList.add('open');
        open.push({ card, node });
        if (open.length < 2) return;
        busy = true;
        const [a, b] = open;
        open = [];
        if (a.card.c === b.card.c) {
          a.node.classList.add('matched'); b.node.classList.add('matched');
          C.sfx.good();
          await C.speak(name(a.card.c));
          matched++;
          busy = false;
          if (matched === nPairs) {
            C.confetti();
            await C.speak(t('bravo'));
            resolve();
          }
        } else {
          await C.sleep(1100);
          a.node.classList.remove('open'); b.node.classList.remove('open');
          busy = false;
        }
      });
      grid.append(node);
    }
    stage.replaceChildren(el('div.f-q.d', grid));
    C.prompt(t('pairs'));
  });
}

async function endScreen(stage, stars, stickers, unlocked, alive) {
  C.sfx.win();
  C.confetti();
  const row = el('div.f-end-stars', Array.from({ length: Math.max(stars, 1) }, (_, i) =>
    el('span', { style: { animationDelay: i * 0.15 + 's' } }, stars ? '⭐' : '🌟')));
  const box = el('div.f-end',
    el('div.f-trophy', '🏆'),
    row,
    stickers.length ? el('div.f-end-stickers', stickers.map(c => el('div.stamp', { style: `--k:${CONT[c.k].c}` }, flagImg(c)))) : null,
    el('div.f-end-btns',
      el('button.f-round.again', { type: 'button', 'aria-label': 'play again', onclick: () => { C.sfx.tap(); C.go('#/flags/play?' + Date.now()); } }, '🔁'),
      el('button.f-round.home', { type: 'button', 'aria-label': 'home', onclick: () => { C.sfx.tap(); C.go('#/flags'); } }, '🏠')));
  stage.replaceChildren(box);
  const say = [starsText(stars)];
  if (stickers.length) say.push(t('sticker'));
  await C.prompt(say);
  if (!alive() || !unlocked.length) return;
  await C.sleep(400);
  if (!alive()) return;
  const pack = el('div.f-pack', el('div.f-pack-title', '🎁'), el('div.f-pack-grid', unlocked.map((c, i) =>
    el('button.f-tile', { type: 'button', style: { animationDelay: i * 0.12 + 's' }, onclick: () => C.speak(name(c)) }, flagImg(c), el('span.badge.new', '✨')))));
  box.querySelector('.f-end-btns').before(pack);
  C.confetti(['🎁', '🚩', '✨']);
  C.prompt(t('newPack'));
}

function starsText(n) {
  if (n === 0) return t('goodTry');
  if (n === 1) return t('starsWon1');
  if (lang() === 'ar') return n === 2 ? t('starsWon2') : n <= 10 ? t('starsWon', { n }) : t('starsWonMany', { n });
  return t('starsWon', { n });
}

// ---------- Passport (sticker album) ----------
function albumScreen(root) {
  C.setBack('#/flags');
  const pool = new Set(poolList().map(c => c.c));
  const sections = KIDS_CONT.map(k => {
    const all = DATA.filter(c => c.k === k);
    const got = all.filter(c => st(c).m);
    const show = all.filter(c => st(c).m || pool.has(c.c));
    return el('section.f-alb-sec', { style: `--k:${CONT[k].c}` },
      el('div.f-alb-head', el('span.m', CONT[k].e), el('span.cnt', '⭐ ' + got.length), label(kname(k))),
      el('div.f-alb-grid', show.map((c, i) => st(c).m
        ? el('button.stamp', { type: 'button', style: `--r:${(i * 37 % 11) - 5}deg`, onclick: () => { C.sfx.tap(); C.speak(name(c)); } }, flagImg(c), label(name(c)))
        : el('div.slot', flagImg(c)))));
  });
  root.append(el('div.f-album', el('div.f-alb-cover', '🛂'), sections));
  C.prompt(t('album'));
}

// ---------- Parent panel ----------
export function parentPanel(box, core, { reset }) {
  const mastered = DATA.filter(c => st(c).m).length;
  const met = DATA.filter(c => st(c).q > 0 || state.seen[c.c]).length;
  const rows = KIDS_CONT.map(k => {
    const all = DATA.filter(c => c.k === k);
    const m = all.filter(c => st(c).m).length;
    const s = all.filter(c => st(c).q > 0 || state.seen[c.c]).length;
    return el('div.p-bar', el('span.p-bar-l', CONT[k].e + ' ' + CNAME.en[k]),
      el('div.p-bar-track', el('div.p-bar-seen', { style: { width: (s / all.length * 100) + '%' } }), el('div.p-bar-fill', { style: { width: (m / all.length * 100) + '%', background: CONT[k].c } })),
      el('span.p-bar-n', `${m} / ${s} / ${all.length}`));
  });
  const weak = DATA.filter(c => st(c).q > 0 && st(c).l <= 1).slice(0, 12);
  box.append(
    el('p', `Mastered (sticker): ${mastered} · Met: ${met} · Unlocked for quiz: ${state.u} / ${DATA.length} · Sessions played: ${state.s}`),
    el('div.p-bars', rows),
    el('p.hint', 'Bars: coloured = mastered, grey = met / seen in Explore. Numbers: mastered / met / total.'),
    ...(weak.length ? [el('div', el('p', 'Needs practice:'), el('div.p-weak', weak.map(c => el('img.flag', { src: flagSrc(c), title: c.en }))))] : []),
    el('div',
      el('button.p-btn', { type: 'button', onclick: () => { state.u = Math.min(DATA.length, state.u + PACK); C.save(); box.replaceChildren(el('h3', '🚩 Flags')); parentPanel(box, core, { reset }); } }, '+6 flags'),
      el('button.p-btn', { type: 'button', onclick: () => { state.u = DATA.length; C.save(); box.replaceChildren(el('h3', '🚩 Flags')); parentPanel(box, core, { reset }); } }, 'Unlock all 195 / Tout débloquer'),
      el('button.p-btn.red', { type: 'button', onclick: () => { if (confirm('Reset flags progress and stars? / Réinitialiser les drapeaux et les étoiles ?')) { reset(); core.store.stars = 0; core.save(); core.refreshTopbar(); box.replaceChildren(el('h3', '🚩 Flags')); parentPanel(box, core, { reset }); } } }, 'Reset flags + stars / Réinitialiser drapeaux + étoiles'),
    ),
  );
}

// Test hooks (used by the automated tester)
export const _test = { get state() { return state; }, compose, poolList, checkUnlock, distractors, record, st, DATA: () => DATA, BY: () => BY };
