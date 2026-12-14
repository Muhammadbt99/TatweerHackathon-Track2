// Home: what Qadimoon is, and three doors in. A visitor plans a day, an owner sees who is coming,
// and a young local looks for the hours where a stall would sell.
import { el, icon } from './dom.js';
import { t, language, dateText } from './words.js';
import { clockText } from './time.js';
import { isDemo } from './store.js';
import { finjan } from './screen-train.js';

// The words in the sky: the Arabic name and what it means, then what it does.
export function homeSky() {
  return [el('p', { class: 'sky-small' }, el('span', { lang: 'ar' }, t('appName', {}, 'ar')), ' ', t('brandMeans')),
    el('p', { class: 'sky-big sky-tag in' }, t('tagline'))];
}

// One door: a big link with an icon, a name and one plain sentence.
const door = (kind, href, node, word, why) => el('a', { class: `door ${kind}`, href },
  el('span', { class: 'door-node' }, icon(node)),
  el('span', { class: 'door-words' }, el('strong', {}, t(word)), el('small', {}, t(why))),
  icon('go'));

// A trip already planned in this browser: back to it in one tap, or end it.
function tripCard(app) {
  const trip = app.trip();
  if (isDemo || !trip || (!app.day && !app.order.length)) return null; // the demo's trip is pretend
  const open = () => (app.day ? app.go('now') : app.planDay());
  return el('section', { class: 'trip-card', 'aria-labelledby': 'trip-card-title' },
    el('div', { class: 'trip-card-words' },
      el('h2', { id: 'trip-card-title' }, t('tripCard')),
      el('p', { class: 'trip-card-when' }, dateText(trip.date)),
      el('p', {}, t('tripLine', { arrive: clockText(trip.arrive), depart: clockText(trip.depart % 1440) }),
        app.order.length ? ` · ${app.order.length === 1 ? t('tripPlace') : t('tripPlaces', { n: app.order.length })}` : '')),
    el('div', { class: 'trip-card-buttons' },
      el('button', { class: 'big', type: 'button', onclick: open }, t(app.day ? 'tripNow' : 'tripOpen')),
      el('button', { class: 'trip-end', type: 'button', onclick: () => app.endTrip() }, t('tripEnd'))));
}

export function homeScreen(app) {
  const lang = `lang=${language()}`;
  return el('div', { class: 'tray home' },
    finjan(),
    el('h1', { class: 'sr' }, `${t('appName')}: ${t('tagline')}`),
    tripCard(app),
    el('h2', { class: 'sr' }, t('doorsTitle')),
    el('ul', { class: 'doors' },
      el('li', {}, door('visit', '#train', 'train', 'doorVisit', 'doorVisitWhy')),
      // The owner's door opens the page for every business: when visitors come, and about how many.
      el('li', {}, door('owner', `business.html?${lang}`, 'board', 'doorOwner', 'doorOwnerWhy')),
      el('li', {}, door('gaps', `gaps.html?${lang}`, 'stall', 'doorGaps', 'doorGapsWhy'))),
    // closed until asked for: the doors come first
    el('details', { class: 'how' },
      el('summary', {}, el('h2', { id: 'how-title' }, t('howTitle'))),
      el('ol', {}, [['train', 'how1'], ['bell', 'how2'], ['board', 'how3']].map(([node, word]) =>
        el('li', {}, el('span', { class: 'how-node' }, icon(node)), el('p', {}, t(word)))))));
}
