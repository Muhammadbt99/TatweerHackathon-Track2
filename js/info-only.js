// Businesses whose owner agreed in writing to be on Qadimoon, but that visitors cannot go to now.
// They show on "Food near the station" for information only. They are kept out of data/places.json on purpose:
// the planner never sees them, and they have no map point, no directions and no phone, so we send nobody there.
// The owner's yes is logged in evidence/contact-log.csv.
import { el, icon } from './dom.js';
import { t, pick } from './words.js';

export const INFO_ONLY = [
  {
    id: 'la-familia-farm', station: 'liwa', kind: 'farm', agreed: '2026-12-18',
    name: { en: 'La Familia Farm', ar: 'مزرعة لا فاميليا' },
    about: { en: 'An egg farm in Liwa.', ar: 'مزرعة بيض في ليوا.' },
    notes: [
      { en: 'Egg sales are paused for now.', ar: 'بيع البيض متوقف حاليًا.' },
      { en: 'Not open to visitors.', ar: 'غير مفتوحة للزوار.' },
    ],
  },
];

// The other owners who agreed in writing: visitors can go there now, so they are in data/places.json (js/joined.js).
export const agreedPlaces = places => (places ?? []).filter(p => p.ownerAgreed === true && !p.example);

export const infoOnlyFor = station => INFO_ONLY.filter(p => p.station === station);

export function infoOnlySection(list) {
  if (!list.length) return [];
  return [
    el('h2', { class: 'food-more' }, t('infoOnly.title')),
    el('ul', { class: 'food-list' }, list.map(p => el('li', { class: 'food-card info-only', 'data-info': p.id },
      el('div', { class: 'food-body' },
        el('h3', {}, icon(p.kind), el('span', {}, pick(p.name))),
        el('p', { class: 'food-kind' }, `${t(`food.kind.${p.kind}`)} · ${t('infoOnly.agreed')}`),
        el('p', { class: 'food-about' }, pick(p.about)),
        el('ul', { class: 'info-notes' }, p.notes.map(n => el('li', {}, pick(n)))))))),
  ];
}
