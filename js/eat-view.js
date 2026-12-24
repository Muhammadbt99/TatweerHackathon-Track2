// The places to eat near a station, nearest first: our own, then the map's. In My day's sheet and on food.html.
import { el, icon } from './dom.js';
import { t, pick } from './words.js';
import { callLink } from './messages.js';
import { mapLink } from './eat.js';
import { reviewLine } from './reviews.js';

export const distanceText = (n, fromYou = false) => (n < 0.3 ? t(fromYou ? 'eat.hereYou' : 'eat.here') : t(fromYou ? 'eat.kmYou' : 'eat.km', { n: n < 10 ? n.toFixed(1) : Math.round(n) }));

export function eatList(list, fromYou = false) {
  return el('ul', { class: 'eat' }, list.map(p => el('li', {},
    el('span', { class: 'eat-node', 'aria-hidden': 'true' }, icon(p.kind === 'cafe' ? 'cafe' : 'restaurant')),
    el('div', { class: 'eat-what' },
      el('h3', { dir: 'auto' }, pick(p.name)),
      el('p', {}, `${t(`eat.kind.${p.kind}`)} · ${distanceText(p.km, fromYou)}`), p.hours && el('p', {}, t('eat.hours', p.hours)), p.note && el('p', {}, pick(p.note)), p.ours && reviewLine(p.id)),
    el('div', { class: 'eat-go' },
      p.phone && el('a', { class: 'eat-call', href: callLink(p.phone), 'aria-label': `${t('eat.call')}: ${pick(p.name)}` }, icon('phone')),
      el('a', { class: 'eat-map', href: mapLink(p), target: '_blank', rel: 'noopener' }, t('eat.map'))))));
}
