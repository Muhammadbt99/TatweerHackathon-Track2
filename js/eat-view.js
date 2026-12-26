// The places to eat near a station, nearest first: our own, then the map's. In My day's sheet and on food.html.
import { el, icon } from './dom.js';
import { t, pick, language } from './words.js';
import { closing } from './time.js';
import { callLink } from './messages.js';
import { mapLink } from './eat.js';
import { reviewLine } from './reviews.js';

const kmText = n => (n < 10 ? n.toFixed(1) : Math.round(n));
export const distanceText = (n, start = '') => (n < 0.3 ? t(start ? 'eat.hereYou' : 'eat.here') : t(start ? 'eat.kmYou' : 'eat.km', { n: kmText(n), place: start }));

// `tell`: a link to the words that say you're coming (car.html), or null. Said instead of only a call.
// `open`: for each place, is it open at the chosen time (js/open-at.js): { group, text }. Said instead of its usual hours.
export function eatList(list, fromYou = false, open = null, tell = () => null) {
  return el('ul', { class: 'eat' }, list.map(p => el('li', {},
    el('span', { class: 'eat-node', 'aria-hidden': 'true' }, icon(p.kind === 'cafe' ? 'cafe' : 'restaurant')),
    el('div', { class: 'eat-what' },
      el('h3', { dir: 'auto' }, pick(p.name)),
      el('p', {}, `${p.eats ? pick(p.eats) : t(`eat.kind.${p.kind}`)} · ${open && p.km >= 0.3 ? t('eat.kmShort', { n: kmText(p.km) }) : distanceText(p.km, fromYou)}`),
        open ? el('p', { class: `eat-open ${open(p).group}` }, open(p).text) : [p.hours && el('p', {}, t('eat.hours', p.hours.to === '00:00' ? { ...p.hours, to: closing(0, language()) } : p.hours)), p.note && el('p', {}, pick(p.note))], p.ours && reviewLine(p.id)),
    el('div', { class: 'eat-go' },
      tell(p) ? el('a', { class: 'eat-call', href: tell(p), 'aria-label': `${t('eat.tell')}: ${pick(p.name)}` }, t('eat.tell'))
        : p.phone && el('a', { class: 'eat-call', href: callLink(p.phone), 'aria-label': `${t('eat.call')}: ${pick(p.name)}` }, icon('phone')),
      el('a', { class: 'eat-map', href: mapLink(p), target: '_blank', rel: 'noopener' }, t('eat.map'))))));
}
