// Shared translations for the whole learning hub. Modules can add their own keys with addStrings().
import { store } from './store.js';

const STR = {
  en: {
    tapToStart: 'Tap to start!',
    hello: 'Hello {name}!',
    helloNoName: 'Hello!',
    chooseGame: 'What do you want to learn today?',
    comingSoon: 'Coming soon!',
    bravo: ['Bravo!', 'Great job!', 'Super!', 'Well done!', 'Yes!'],
    tryAgain: ['Try again!', 'Oops, try again!'],
    rightOne: 'This is the right one.',
    starsWon: 'You won {n} stars!',
    starsWon1: 'You won one star!',
    goodbye: 'See you soon!',
    parentHold: 'Grown-ups: hold the lock',
  },
  fr: {
    tapToStart: 'Touche pour commencer !',
    hello: 'Bonjour {name} !',
    helloNoName: 'Bonjour !',
    chooseGame: "Qu'est-ce que tu veux apprendre aujourd'hui ?",
    comingSoon: 'Bientôt !',
    bravo: ['Bravo !', 'Super !', 'Génial !', 'Bien joué !', 'Oui !'],
    tryAgain: ['Essaie encore !', 'Oups, essaie encore !'],
    rightOne: 'Voici la bonne réponse.',
    starsWon: 'Tu as gagné {n} étoiles !',
    starsWon1: 'Tu as gagné une étoile !',
    goodbye: 'À bientôt !',
    parentHold: 'Parents : maintenez le cadenas',
  },
  ar: {
    tapToStart: 'المَسْ لِلْبَدْءِ!',
    hello: 'مَرْحَبًا {name}!',
    helloNoName: 'مَرْحَبًا!',
    chooseGame: 'مَاذَا تُرِيدُ أَنْ تَتَعَلَّمَ اليَوْمَ؟',
    comingSoon: 'قَرِيبًا!',
    bravo: ['أَحْسَنْتَ!', 'رَائِعٌ!', 'مُمْتَازٌ!', 'بَارَكَ اللهُ فِيكَ!', 'نَعَمْ!'],
    tryAgain: ['حَاوِلْ مَرَّةً أُخْرَى!', 'أُوهْ، حَاوِلْ مَرَّةً أُخْرَى!'],
    rightOne: 'هَذَا هُوَ الجَوَابُ الصَّحِيحُ.',
    starsWon: 'رَبِحْتَ {n} نُجُومٍ!',
    starsWon1: 'رَبِحْتَ نَجْمَةً وَاحِدَةً!',
    goodbye: 'إِلَى اللِّقَاءِ!',
    parentHold: 'للوالدين: اضغط مطولًا على القفل',
  },
};

export const LANGS = [
  { id: 'en', label: 'English', flag: 'gb', speech: 'en-US' },
  { id: 'fr', label: 'Français', flag: 'fr', speech: 'fr-FR' },
  { id: 'ar', label: 'العربية', flag: 'dz', speech: 'ar-SA' },
];

export function addStrings(extra) {
  for (const l of Object.keys(extra)) Object.assign(STR[l] || (STR[l] = {}), extra[l]);
}

export function lang() {
  return store.settings.lang || 'fr';
}

export function speechLang() {
  return (LANGS.find(l => l.id === lang()) || LANGS[0]).speech;
}

export function t(key, vars = {}) {
  let s = (STR[lang()] && STR[lang()][key]) ?? STR.en[key] ?? key;
  if (Array.isArray(s)) s = s[Math.floor(Math.random() * s.length)];
  return String(s).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
}

export function applyDir() {
  document.documentElement.lang = lang();
  document.documentElement.dir = lang() === 'ar' ? 'rtl' : 'ltr';
}
