// Saved places: a heart, kept only on this phone. A saved place is preferred when a day is planned (js/goal.js withSaved),
// and Home lists them. Any page can use it: heart(id, name) is the button; put css/saved.css in the page.
import { el, svgEl } from './dom.js';
import { language } from './words.js';
import { load, save } from './store.js';

export const SAVED_WORDS = {
  en: { save: 'Save {place}', title: 'Saved places', map: 'Map', see: 'See it', none: 'Tap a heart to save a place here.', note: 'Kept only on this phone.' },
  ar: { save: 'احفظ {place}', title: 'الأماكن المحفوظة', map: 'الخريطة', see: 'شاهده', none: 'اضغط على القلب لتحفظ مكانًا هنا.', note: 'محفوظة على هذا الهاتف فقط.' },
};
const MOST = 60;
const say = (key, vars = {}) => SAVED_WORDS[language()][key].replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
export const savedWord = say;

// [{ id, name }], the newest first. The name is kept too, so a place this version does not know still has one.
export const savedPlaces = () => load('saved') ?? [];
export const savedIds = () => savedPlaces().map(p => p.id);
export const isSaved = id => savedIds().includes(id);

// Saves it, or takes it out. Answers whether it is saved now. `name`: words, or { en, ar }.
export function toggleSaved(id, name = null) {
  const list = savedPlaces(), on = !list.some(p => p.id === id);
  save('saved', on ? [{ id, name: name ?? id }, ...list].slice(0, MOST) : list.filter(p => p.id !== id));
  return on;
}

const shape = () => svgEl('svg', { class: 'icon', viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false' },
  svgEl('path', { d: 'M12 20S3.500 14.800 3.500 9A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 8.500 2C20.500 14.800 12 20 12 20Z' }));

// The button. `changed(saved)` runs after a tap.
export function heart(id, name, changed = () => {}) {
  const shown = name && typeof name === 'object' ? name[language()] ?? name.en : name ?? id;
  return el('button', { type: 'button', class: 'heart', 'aria-pressed': String(isSaved(id)), 'aria-label': say('save', { place: shown }), onclick: e => {
    e.stopPropagation();
    const on = toggleSaved(id, name);
    e.currentTarget.setAttribute('aria-pressed', String(on));
    changed(on);
  } }, shape());
}
