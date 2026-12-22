// Learning hub shell: splash, router, home screen, top bar and parent corner.
import { store, save, saveNow, moduleState, resetModule, resetAll } from './store.js';
import { t, lang, LANGS, applyDir, speechLang } from './i18n.js';
import { speak, stopSpeech, unlockSpeech, hasVoiceFor, hasSpeech, voicesFor, voiceFor } from './speech.js';
import { sfx } from './sfx.js';
import { el, confetti, holdButton, flyStar, sleep, shuffle } from './ui.js';
import { MODULES } from '../modules/registry.js';

export const APP_VERSION = 'v9';
const view = document.getElementById('view');
const topbar = document.getElementById('topbar');
const loaded = {};        // module id -> module code
let current = null;       // currently rendered module
let backTarget = null;
let promptText = null;

// ---------- Core API handed to every module ----------
export const core = {
  store, save, moduleState, t, lang, speak, stopSpeech, sfx, el, confetti, sleep, shuffle, flyStar,
  go(hash) { location.hash = hash; },
  setBack(hash) { backTarget = hash; renderTopbar(); },
  /** Set the spoken instruction for the current screen (replayable with the 🔊 button). */
  prompt(text, speakNow = true) {
    promptText = text;
    renderTopbar();
    return speakNow ? speak(text) : Promise.resolve();
  },
  addStars(n, fromEl) {
    store.stars += n;
    save();
    if (fromEl) flyStar(fromEl);
    setTimeout(renderTopbar, fromEl ? 700 : 0);
  },
  refreshTopbar: () => renderTopbar(),
};
window.__core = core; // handy for debugging / tests

// ---------- Top bar ----------
function renderTopbar() {
  topbar.replaceChildren(
    backTarget != null
      ? el('button.icon-btn.back', { type: 'button', 'aria-label': 'back', onclick: () => { sfx.tap(); stopSpeech(); core.go(backTarget); } }, el('span.arrow', '⬅'))
      : el('span.icon-btn.placeholder'),
    promptText
      ? el('button.icon-btn.replay', { type: 'button', 'aria-label': 'repeat', onclick: () => speak(promptText) }, '🔊')
      : el('span.icon-btn.placeholder'),
    el('div.star-count', { 'aria-label': 'stars' }, '⭐', el('b', store.stars)),
  );
}

// ---------- Router ----------
async function route() {
  stopSpeech();
  const segs = location.hash.replace(/^#\/?/, '').split('?')[0].split('/').filter(Boolean);
  promptText = null;
  if (!segs.length) {
    if (current && current.stop) current.stop();
    current = null;
    return renderHub();
  }
  const def = MODULES.find(m => m.id === segs[0] && m.enabled);
  if (!def) return core.go('#/');
  try {
    if (!loaded[def.id]) {
      view.replaceChildren(el('div.loading', el('div.spinner', def.icon)));
      const mod = await def.load();
      await mod.init(core);
      loaded[def.id] = mod;
    }
    const mod = loaded[def.id];
    if (current && current !== mod && current.stop) current.stop();
    current = mod;
    view.replaceChildren();
    view.removeAttribute('dir');
    view.removeAttribute('lang');
    view.className = 'view mod-' + def.id;
    document.body.dataset.module = def.id;
    await mod.render(segs.slice(1), view, core);
  } catch (e) {
    console.error(e);
    view.replaceChildren(el('div.error', '😕', el('small', String(e && e.message || e))));
  }
}

// ---------- Child's photo (kept only on this device, never uploaded) ----------
const PHOTO_KEY = 'learning-hub.photo';
function photo() { try { return localStorage.getItem(PHOTO_KEY); } catch (e) { return null; } }
function setPhoto(dataUrl) { try { dataUrl ? localStorage.setItem(PHOTO_KEY, dataUrl) : localStorage.removeItem(PHOTO_KEY); return true; } catch (e) { return false; } }
/** Square crop centred on the upper part of the picture (where the face usually is), 400×400 JPEG. */
function makeAvatar(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const portrait = img.naturalHeight > img.naturalWidth * 1.2;
      const side = portrait ? Math.min(img.naturalWidth * 0.72, img.naturalHeight * 0.34) : Math.min(img.naturalWidth, img.naturalHeight) * 0.85;
      const cx = img.naturalWidth / 2, cy = img.naturalHeight * (portrait ? 0.34 : 0.42);
      const sx = Math.max(0, Math.min(img.naturalWidth - side, cx - side / 2));
      const sy = Math.max(0, Math.min(img.naturalHeight - side, cy - side / 2));
      const c = document.createElement('canvas');
      c.width = c.height = 400;
      c.getContext('2d').drawImage(img, sx, sy, side, side, 0, 0, 400, 400);
      URL.revokeObjectURL(img.src);
      resolve(c.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}

// ---------- Home (hub) ----------
function renderHub() {
  view.className = 'view hub';
  document.body.dataset.module = 'hub';
  view.removeAttribute('dir');
  view.removeAttribute('lang');
  applyDir();
  backTarget = null;
  const name = store.settings.name;
  const tiles = MODULES.filter(m => m.enabled).map(m => el('button.tile' + (m.enabled ? '' : '.locked'), {
    type: 'button',
    style: { '--c': m.color },
    'data-module': m.id,
    onclick: () => {
      sfx.tap();
      if (m.enabled) core.go('#/' + m.id);
      else speak(m.title[lang()] + '. ' + t('comingSoon'));
    },
  }, el('span.tile-icon', m.icon), m.enabled ? null : el('span.tile-lock', '🔒'),
     store.settings.showText ? el('span.tile-label', m.title[lang()]) : null));

  view.replaceChildren(
    el('div.hub-hello',
      photo() ? el('div.hub-photo', el('img', { src: photo(), alt: '' })) : el('span.wave', '👋'),
      name ? el('span.hub-name', name) : null),
    el('div.tiles', tiles),
    el('div.parent-corner', holdButton('🔒', 2500, openParent)),
    el('div.app-version', APP_VERSION),
  );
  core.prompt([name ? t('hello', { name }) : t('helloNoName'), t('chooseGame')]);
}

// ---------- Parent corner ----------
function openParent() {
  sfx.good();
  stopSpeech();
  const overlay = el('div.parent-overlay');
  const close = () => { overlay.remove(); saveNow(); route(); };

  const voiceInfo = code => hasVoiceFor(LANGS.find(l => l.id === code).speech)
    ? el('span.ok', '🔊 ✓')
    : el('span.warn', '⚠️ voice missing');

  const langRow = el('div.p-row.langs', LANGS.map(l => el('button.p-lang' + (lang() === l.id ? '.on' : ''), {
    type: 'button',
    onclick: () => {
      store.settings.lang = l.id; saveNow(); applyDir();
      overlay.remove(); openParent();
      speak(l.id === 'ar' ? 'مَرْحَبًا!' : l.id === 'fr' ? 'Bonjour !' : 'Hello!');
    },
  }, el('b', l.label), voiceInfo(l.id))));

  // Voice picker (the app prefers a male voice; parents can choose another one here)
  const voiceBox = el('div.p-voices');
  const renderVoices = () => {
    const langsShown = [...new Set([lang(), 'ar'])];
    voiceBox.replaceChildren(el('h3', '🎙️ Voix masculine / Male voice / الصوت'));
    for (const id of langsShown) {
      const L = LANGS.find(l => l.id === id);
      const list = voicesFor(L.speech);
      const current = voiceFor(L.speech);
      voiceBox.append(
        el('div.p-voice-lang', L.label + (id === 'ar' && lang() !== 'ar' ? ' (Coran / القرآن)' : '')),
        list.length ? el('span') : el('p.warn', 'No voice installed for this language on this device.'),
        ...list.map(v => el('button.p-voice' + (current && v.voiceURI === current.voiceURI ? '.on' : ''), {
          type: 'button',
          onclick: () => {
            store.settings.voices = Object.assign({}, store.settings.voices, { [id]: v.voiceURI });
            saveNow();
            renderVoices();
            speak(id === 'ar' ? 'أَحْسَنْتَ! هَيَّا نَتَعَلَّمُ.' : id === 'fr' ? 'Bravo ! On apprend ensemble.' : "Well done! Let's learn together.", { lang: L.speech });
          },
        }, '▶ ' + v.name)),
      );
    }
  };
  renderVoices();
  if (window.speechSynthesis && speechSynthesis.addEventListener) speechSynthesis.addEventListener('voiceschanged', renderVoices);

  const photoPreview = el('div.p-photo', photo() ? el('img', { src: photo(), alt: '' }) : el('span', '🧒'));
  const photoInput = el('input', { type: 'file', accept: 'image/*', hidden: true });
  photoInput.addEventListener('change', async () => {
    const f = photoInput.files && photoInput.files[0];
    if (!f) return;
    try {
      const url = await makeAvatar(f);
      if (!setPhoto(url)) return alert('Not enough space on this device.');
      photoPreview.replaceChildren(el('img', { src: url, alt: '' }));
    } catch (e) { alert('Could not read this picture.'); }
  });
  const photoRow = el('div.p-photo-row', photoPreview,
    el('button.p-btn', { type: 'button', onclick: () => photoInput.click() }, '📷 Choisir une photo / Choose photo'),
    el('button.p-btn', { type: 'button', onclick: () => { setPhoto(null); photoPreview.replaceChildren(el('span', '🧒')); } }, '✖'),
    photoInput,
    el('p.hint', 'La photo reste uniquement sur cet appareil (elle n’est jamais envoyée sur internet ni sur GitHub). À faire une fois sur l’iPad et une fois sur le téléphone.'));

  const nameInput = el('input.p-input', { type: 'text', value: store.settings.name, placeholder: 'Name / Prénom / الاسم', maxlength: 20 });
  nameInput.addEventListener('input', () => { store.settings.name = nameInput.value.trim(); save(); });

  const toggle = (key, label) => {
    const cb = el('input', { type: 'checkbox' });
    cb.checked = !!store.settings[key];
    cb.addEventListener('change', () => { store.settings[key] = cb.checked; save(); });
    return el('label.p-toggle', cb, el('span', label));
  };

  const modulePanels = el('div.p-modules');
  for (const m of MODULES.filter(m => m.enabled)) {
    const box = el('section.p-card', el('h3', m.icon + ' ' + m.title[lang()]));
    modulePanels.append(box);
    (async () => {
      if (!loaded[m.id]) { const mod = await m.load(); await mod.init(core); loaded[m.id] = mod; }
      loaded[m.id].parentPanel?.(box, core, { reset: () => { resetModule(m.id); loaded[m.id].onReset?.(); } });
    })();
  }

  overlay.append(el('div.parent-panel', { dir: 'ltr' },
    el('div.p-head', el('h2', '🔓 Parents · ' + APP_VERSION), el('button.icon-btn', { type: 'button', onclick: close, 'aria-label': 'close' }, '✖')),
    el('section.p-card',
      el('h3', '🗣️ Language / Langue / اللغة'), langRow,
      hasSpeech() ? null : el('p.warn', 'This browser has no speech. Use Safari (iPad) or Chrome (Android).'),
      el('p.hint', 'If a voice is missing: iPad → Settings › Accessibility › Spoken Content › Voices. Android → Settings › Text-to-speech › Google › Install voice data.'),
    ),
    el('section.p-card.p-voice-card',
      voiceBox,
      el('p.hint', 'Voix masculine : touchez une voix pour l’écouter et la choisir. / Male voice: tap a voice to hear and pick it.'),
      el('p.hint', '📱 Android : Chrome utilise la voix choisie dans Android. Paramètres › Système › Langues › Synthèse vocale (Text-to-speech) › Google › ⚙️ › Installer les données vocales › Arabe (puis Français) › choisissez une voix d’homme (écoutez-les avec ▶). Revenez ici et touchez la voix.'),
      el('p.hint', '🍎 iPad : Réglages › Accessibilité › Contenu énoncé › Voix › Arabe › « Maged » (voix d’homme) ; Français › « Thomas ». Puis choisissez-la ici.'),
    ),
    el('section.p-card',
      el('h3', '🧒 Child'), nameInput, photoRow,
      toggle('sound', 'Sound effects / Effets sonores'),
      toggle('showText', 'Show written names (for reading practice) / Afficher les noms écrits'),
    ),
    modulePanels,
    el('section.p-card.danger',
      el('h3', '♻️ Reset'),
      el('button.p-btn.red', { type: 'button', onclick: () => {
        if (confirm('Erase ALL progress and stars on this device? / Effacer toute la progression ?')) { resetAll(); location.reload(); }
      } }, 'Erase everything / Tout effacer'),
    ),
    el('p.hint', 'Tip: add this app to the home screen — iPad: Share › Add to Home Screen. Android: ⋮ › Add to Home screen / Install app.'),
  ));
  document.body.append(overlay);
}

// ---------- Splash (needed on iPad so sound can start after a tap) ----------
function splash() {
  const s = el('div.splash', el('button.splash-btn', { type: 'button', 'aria-label': 'start' }, el('span.globe', '🌍'), el('span.play', '▶')));
  s.querySelector('button').addEventListener('click', () => {
    unlockSpeech();
    sfx.unlock();
    sfx.good();
    s.classList.add('gone');
    setTimeout(() => s.remove(), 400);
    route();
  });
  document.body.append(s);
}

// ---------- Boot ----------
applyDir();
renderTopbar();
window.addEventListener('hashchange', route);
splash();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
