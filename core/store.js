// Local, on-device storage for settings, stars and each module's progress.
const KEY = 'learning-hub.v1';

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* storage unavailable: keep in memory */ }
  return null;
}

const initial = load() || {};
export const store = {
  settings: Object.assign({ lang: 'fr', name: '', sound: true, showText: false }, initial.settings || {}),
  stars: initial.stars || 0,
  modules: initial.modules || {},
};

let timer = null;
let frozen = false;   // set during a full reset so nothing is written back before the reload
export function save() {
  clearTimeout(timer);
  timer = setTimeout(saveNow, 150);
}
export function saveNow() {
  if (frozen) return;
  try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* ignore */ }
}

/** Per-module persistent state object (created on first use). */
export function moduleState(id, defaults = {}) {
  if (!store.modules[id]) store.modules[id] = JSON.parse(JSON.stringify(defaults));
  return store.modules[id];
}

export function resetModule(id) {
  delete store.modules[id];
  saveNow();
}

export function resetAll() {
  frozen = true;
  clearTimeout(timer);
  try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
}

window.addEventListener('pagehide', saveNow);
document.addEventListener('visibilitychange', () => { if (document.hidden) saveNow(); });
