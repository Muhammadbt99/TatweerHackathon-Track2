// Places whose owner agreed in writing to be on Qadimoon, and that visitors can go to now.
// They live in data/places.json with ownerAgreed: true, so the planner can put them in a day like any place;
// on "Food near the station" they also get a card, next to Al Dhafra Honey's, with their photo, the hours they post,
// a link that tells them you're coming, directions, and a link that plans a train day around the place (js/goal.js). The owner's yes is logged in evidence/contact-log.csv.
import { heart } from './saved.js';
import { el, icon } from './dom.js';
import { t, pick, language } from './words.js';
import { directionsLink } from './listing.js';

export const joinedFor = (places, station) =>
  (places ?? []).filter(p => p.ownerAgreed === true && p.status === 'open' && p.nearestStation === station);

// One card, shown in the same list as Al Dhafra Honey (js/online-shops.js)
// `tell`: a link to the words that say you're coming (car.html), or null in the demo
export function joinedCard(p, tell = null) {
  return el('li', { class: 'food-card joined', id: p.id, 'data-joined': p.id },
    p.picture ? el('img', { class: 'food-cover', src: p.picture, alt: '', loading: 'lazy' })
      : el('div', { class: 'food-cover none', 'aria-hidden': 'true' }, icon(p.kind)),
    el('div', { class: 'food-body' },
      el('div', { class: 'food-head' }, el('h3', {}, pick(p.name)), heart(p.id, p.name)),
      el('p', { class: 'food-kind' }, [t(`food.kind.${p.kind}`), language() === 'ar' ? p.townAr : p.town].filter(Boolean).join(' · ')),
      p.what && el('p', { class: 'food-about' }, pick(p.what)),
      p.hoursNote && el('p', { class: 'joined-hours' }, icon('clock'), el('span', {}, pick(p.hoursNote))),
      el('div', { class: 'food-go' },
        tell && el('a', { class: 'food-btn main', href: tell, 'aria-label': `${t('eat.tell')}: ${pick(p.name)}` }, t('eat.tell')),
        el('a', { class: tell ? 'food-btn' : 'food-btn main', href: directionsLink(p), target: '_blank', rel: 'noopener' }, icon('go'), t('food.directions')),
        el('a', { class: 'food-btn joined-plan', href: `./?go=${encodeURIComponent(p.id)}&lang=${language()}` }, icon('train'), t('online.plan')))));
}
