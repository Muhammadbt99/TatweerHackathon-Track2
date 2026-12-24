// Places whose owner agreed in writing to be on Qadimoon, and that visitors can go to now.
// They live in data/places.json with ownerAgreed: true, so the planner can put them in a day like any place;
// on "Food near the station" they also get a card of their own, with the owner's photo, the hours they post,
// and directions. The owner's yes is logged in evidence/contact-log.csv.
import { el, icon } from './dom.js';
import { t, pick, language } from './words.js';
import { directionsLink } from './listing.js';

export const joinedFor = (places, station) =>
  (places ?? []).filter(p => p.ownerAgreed === true && p.status === 'open' && p.nearestStation === station);

export function joinedSection(list) {
  if (!list.length) return [];
  return [
    el('h2', { class: 'food-more' }, t('joined.title')),
    el('ul', { class: 'food-list' }, list.map(p => el('li', { class: 'food-card joined', id: p.id, 'data-joined': p.id },
      p.picture ? el('img', { class: 'food-cover', src: p.picture, alt: '', loading: 'lazy' })
        : el('div', { class: 'food-cover none', 'aria-hidden': 'true' }, icon(p.kind)),
      el('div', { class: 'food-body' },
        el('h3', {}, pick(p.name)),
        el('p', { class: 'food-kind' }, [t(`food.kind.${p.kind}`), language() === 'ar' ? p.townAr : p.town, t('ownerAgreed')].filter(Boolean).join(' · ')),
        p.what && el('p', { class: 'food-about' }, pick(p.what)),
        p.hoursNote && el('p', { class: 'joined-hours' }, icon('clock'), el('span', {}, pick(p.hoursNote))),
        el('div', { class: 'food-go' },
          el('a', { class: 'food-btn main', href: directionsLink(p), target: '_blank', rel: 'noopener' }, icon('go'), t('food.directions'))))))),
  ];
}
