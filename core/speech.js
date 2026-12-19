// Text-to-speech using the voice built into the device (free, works offline once voices are installed).
import { speechLang } from './i18n.js';
import { store } from './store.js';

const synth = window.speechSynthesis;
let voices = [];
function refreshVoices() { voices = synth ? synth.getVoices() : []; }
if (synth) {
  refreshVoices();
  synth.addEventListener?.('voiceschanged', refreshVoices);
}

export function hasSpeech() { return !!synth; }

// Name hints used to prefer a male voice when the parent has not picked one.
const MALE = /maged|majed|tarik|tariq|hamed|naayf|omar|fahed|hassan|khalid|muhammad|ahmad|male|homme|daniel|thomas|aaron|fred|rishi|arthur|oliver|reed|eddy|rocko|ralph|alex|guy|nicolas|henri|paul|jacques|mathieu|ar-xa-x-arc|ar-xa-x-ard|fr-fr-x-frd|fr-fr-x-vlf|en-us-x-iom|en-us-x-iol|en-gb-x-rjs|en-gb-x-gbd/i;
const FEMALE = /laila|layla|salma|mariam|maryam|zeina|hoda|amira|sara|female|femme|am[eé]lie|audrey|marie|samantha|karen|moira|tessa|zira|hortense|julie|fiona|victoria|kate|serena|martha|flo|sandy|shelley|siri female|ar-xa-x-arz|fr-fr-x-fra|fr-fr-x-frc|en-us-x-sfg|en-us-x-tpf/i;

/** All voices for a base language like 'ar'. */
export function voicesFor(tag) {
  if (!voices.length) refreshVoices();
  const base = tag.split('-')[0].toLowerCase();
  return voices.filter(v => v.lang && v.lang.replace('_', '-').toLowerCase().startsWith(base));
}

/** Best voice for a BCP-47 language like 'ar-SA': the parent's choice, else a male-sounding voice. */
export function voiceFor(tag) {
  const same = voicesFor(tag);
  if (!same.length) return null;
  const base = tag.split('-')[0].toLowerCase();
  const chosen = store.settings.voices && store.settings.voices[base];
  if (chosen) {
    const v = same.find(v => v.voiceURI === chosen || v.name === chosen);
    if (v) return v;
  }
  const exact = same.filter(v => v.lang.replace('_', '-').toLowerCase() === tag.toLowerCase());
  const pool = exact.length ? exact : same;
  const male = pool.filter(v => MALE.test(v.name + ' ' + v.voiceURI) && !FEMALE.test(v.name));
  const notFemale = pool.filter(v => !FEMALE.test(v.name + ' ' + v.voiceURI));
  const pick = male.length ? male : notFemale.length ? notFemale : pool;
  return pick.find(v => /enhanced|premium|natural/i.test(v.name)) || pick.find(v => v.localService) || pick[0];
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
      u.pitch = 1;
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
