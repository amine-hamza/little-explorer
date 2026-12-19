// Text-to-speech using the voice built into the device (free, works offline once voices are installed).
import { speechLang } from './i18n.js';

const synth = window.speechSynthesis;
let voices = [];
function refreshVoices() { voices = synth ? synth.getVoices() : []; }
if (synth) {
  refreshVoices();
  synth.addEventListener?.('voiceschanged', refreshVoices);
}

export function hasSpeech() { return !!synth; }

/** Best voice for a BCP-47 language like 'ar-SA' (falls back to any voice of the same base language). */
export function voiceFor(tag) {
  if (!voices.length) refreshVoices();
  const base = tag.split('-')[0].toLowerCase();
  const same = voices.filter(v => v.lang && v.lang.replace('_', '-').toLowerCase().startsWith(base));
  if (!same.length) return null;
  const exact = same.filter(v => v.lang.replace('_', '-').toLowerCase() === tag.toLowerCase());
  const pool = exact.length ? exact : same;
  // Prefer nicer/natural voices when the platform exposes them
  return pool.find(v => /enhanced|premium|natural|google/i.test(v.name)) || pool.find(v => v.localService) || pool[0];
}

export function hasVoiceFor(tag) { return !!voiceFor(tag); }

let queueId = 0;
/**
 * Speak text (string or array of strings, spoken one after another).
 * Returns a promise resolved when finished (or after a timeout if speech is unavailable).
 */
export function speak(text, { lang = speechLang(), rate = 0.88, interrupt = true } = {}) {
  const parts = (Array.isArray(text) ? text : [text]).filter(Boolean);
  if (!synth || !parts.length) return Promise.resolve();
  const id = ++queueId;
  if (interrupt) synth.cancel();
  const voice = voiceFor(lang);
  return new Promise(resolve => {
    let i = 0;
    const next = () => {
      if (id !== queueId || i >= parts.length) return resolve();
      const u = new SpeechSynthesisUtterance(parts[i++]);
      u.lang = lang;
      if (voice) { try { u.voice = voice; } catch (e) { /* keep default voice */ } }
      u.rate = rate;
      u.pitch = 1.1;
      let done = false;
      const finish = () => { if (!done) { done = true; clearTimeout(guard); next(); } };
      u.onend = finish;
      u.onerror = finish;
      // Safety net: some browsers never fire onend
      const guard = setTimeout(finish, 1200 + parts[i - 1].length * 120);
      synth.speak(u);
    };
    next();
  });
}

export function stopSpeech() { queueId++; synth && synth.cancel(); }

/** iOS needs a first utterance inside a user gesture to enable audio. */
export function unlockSpeech() {
  if (!synth) return;
  const u = new SpeechSynthesisUtterance(' ');
  u.volume = 0;
  synth.speak(u);
}
