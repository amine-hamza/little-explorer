// The list of learning modules shown on the hub home screen.
// To add a new module later: create modules/<id>/<id>.js exporting init/render/parentPanel,
// then add an entry here with enabled: true.
export const MODULES = [
  {
    id: 'flags',
    icon: '🚩',
    color: '#3A86FF',
    title: { en: 'Flags of the world', fr: 'Drapeaux du monde', ar: 'أعلام العالم' },
    enabled: true,
    load: () => import('./flags/flags.js'),
  },
  {
    id: 'quran',
    icon: '📖',
    color: '#2a9d8f',
    title: { en: 'Holy Quran', fr: 'Saint Coran', ar: 'القرآن الكريم' },
    enabled: true,
    load: () => import('./quran/quran.js'),
  },
  { id: 'letters', icon: '🔤', color: '#FF5A5F', title: { en: 'Letters', fr: 'Lettres', ar: 'الحروف' }, enabled: false },
  { id: 'numbers', icon: '🔢', color: '#2EC4B6', title: { en: 'Numbers', fr: 'Chiffres', ar: 'الأرقام' }, enabled: false },
  { id: 'animals', icon: '🦁', color: '#F5B700', title: { en: 'Animals', fr: 'Animaux', ar: 'الحيوانات' }, enabled: false },
  { id: 'colors', icon: '🎨', color: '#9B5DE5', title: { en: 'Colors & shapes', fr: 'Couleurs et formes', ar: 'الألوان والأشكال' }, enabled: false },
];
