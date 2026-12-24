// Home: what Qadimoon is, and two doors in. A visitor plans a day; a business sees when visitors come.
import { essentialsSheet } from './sheets.js';
import { el, icon } from './dom.js';
import { t, language, dateText } from './words.js';
import { addDays, clockText, dubaiDate, dubaiMinutes } from './time.js';
import { now } from './clock.js';
import { snapTrains, timetable } from './planner.js';
import { isDemo } from './store.js';
import { finjan } from './screen-train.js';
import { askAvailable } from './ask.js';
import { pastTrips, forgetTrips, tripLink } from './trips.js';
import { save } from './store.js';
import { copySheet } from './messages.js';
import { installItem } from './install.js';

// The words in the sky: the Arabic name and what it means, then what it does.
export function homeSky() {
  // sky-name: hidden in Arabic (css/home.css), where the name needs no explanation
  return [el('p', { class: 'sky-small sky-name' }, el('span', { lang: 'ar' }, t('appName', {}, 'ar')), ' ', t('brandMeans')),
    el('p', { class: 'sky-big sky-tag in' }, t('tagline'))];
}

// One door: a big link with an icon, a name and one plain sentence.
// `tags`: a few short facts shown as chips on a phone, where the door is a big card.
const door = (kind, href, node, word, why, tags = []) => el('a', { class: `door ${kind}`, href },
  el('span', { class: 'door-node' }, icon(node)),
  el('span', { class: 'door-art', 'aria-hidden': 'true' }, icon(node)),
  tags.length > 0 && el('span', { class: 'door-tags' }, tags.map(x => el('span', {}, x))),
  el('span', { class: 'door-words' }, el('strong', {}, t(word)), el('small', {}, t(why))),
  icon('go'));

// Today's trains still to come into Liwa (or tomorrow's, late in the day), from the timetable: "08:55 · 15:30 · …"
const trainsToday = app => {
  if (!app.data) return [];
  const today = dubaiDate(now()), trainsOn = date => timetable(app.data.trains, 'liwa', date).arrive;
  const left = trainsOn(today).filter(m => m > dubaiMinutes(now(), today)); // a train that has gone helps nobody
  const next = left.length ? left : trainsOn(addDays(today, 1));
  return next.length ? [t(left.length ? 'doorTrainsToday' : 'doorTrainsTomorrow'), ...next.map(m => clockText(m))] : [];
};

// A trip already planned in this browser: back to it in one tap (it ends from the Now screen).
function tripCard(app) {
  const trip = app.day?.trip ?? app.trip(); // a started day is the one you go back to, whatever is being planned
  const places = app.day ? app.day.stops.length : app.order.length;
  if (isDemo || !trip || (!app.day && !app.order.length)) return null; // the demo's trip is pretend
  const open = () => (app.day ? app.go('now') : app.planDay());
  return el('section', { class: 'trip-card', 'aria-labelledby': 'trip-card-title' },
    el('div', { class: 'trip-card-words' },
      el('h2', { id: 'trip-card-title' }, t('tripCard')),
      el('p', { class: 'trip-card-when' }, dateText(trip.date)),
      el('p', {}, t('tripLine', { arrive: clockText(trip.arrive), depart: clockText(trip.depart % 1440) }),
        places ? ` · ${places === 1 ? t('tripPlace') : t('tripPlaces', { n: places })}` : '')),
    el('div', { class: 'trip-card-buttons' },
      el('button', { class: 'big', type: 'button', onclick: open }, t(app.day ? 'tripNow' : 'tripOpen'))));
}

export function homeScreen(app) {
  const lang = `lang=${language()}`;
  return el('div', { class: 'tray home' },
    finjan(),
    el('h1', { class: 'sr' }, `${t('appName')}: ${t('tagline')}`),
    tripCard(app),
    el('div', { class: 'home-first' }, linkBar(`stage.html?demo=1&${lang}`, 'bell', 'seeIt.link')), // the special part, before the doors
    el('h2', { class: 'sr' }, t('doorsTitle')),
    el('ul', { class: 'doors' },
      el('li', {}, door('visit', '#train', 'train', 'doorVisit', 'doorVisitWhy', trainsToday(app)),
        el('a', { class: 'link door-car', href: `car.html?${lang}${isDemo ? '&demo=1' : ''}` }, t('car.home'))),
      // The owner's door opens the page for every business: when visitors come, and about how many.
      el('li', {}, door('food', `food.html?${lang}${isDemo ? '&demo=1' : ''}`, 'restaurant', 'foodLink', 'foodLinkWhy')),
      el('li', {}, door('owner', `business.html?${lang}`, 'board', 'doorOwner', 'doorOwnerWhy'))),
    el('div', { class: 'home-more' }, linkBar(`together.html?${lang}`, 'board', 'together.link')),
    el('p', { class: 'home-note' }, t('homeNote'), ' ', el('a', { class: 'link', href: `try.html?${lang}` }, t('sides.link'))),
    el('details', { class: 'home-fold' }, el('summary', {}, t('homeMore')), el('ul', { class: 'home-links' }, installItem(app), [[`why.html?${lang}`, 'why.home', 'cafe'], [`numbers.html?${lang}`, 'numbers.title', 'check'], [`local.html?${lang}`, 'local.home', 'train'], [`drivers.html?${lang}`, 'rideAsk.jump', 'car'], [`passport.html?${lang}`, 'passport.home', 'pin']]
      .map(([href, words, name]) => el('li', {}, el('a', { href }, icon(name), el('span', {}, t(words))))))),
    askLink(),
    history(app));
}

// Past trips, kept only on this phone (js/trips.js). One tap plans the same places again, from today.
function history(app) {
  const trips = pastTrips();
  if (!trips.length) return null;
  const again = kept => {
    const form = { ...app.form, station: kept.station, date: dubaiDate(now()), arrive: clockText(kept.arrive), depart: clockText(kept.depart % 1440) };
    Object.assign(form, snapTrains(form, app.data.trains));
    app.form = form;
    app.saveForm();
    app.setOrder(kept.order);
    app.setGoal(null); // the same places as last time, and no others
    const trip = app.trip();
    if (trip) { app.planFor = JSON.stringify([trip.station, trip.date, trip.arrive, trip.depart]); save('planFor', app.planFor); }
    app.go('train');
  };
  const share = async kept => {
    const url = tripLink(kept);
    if (navigator.share) { try { await navigator.share({ url }); return; } catch (error) { if (error.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); app.toast(t('copied')); } catch { copySheet(app, t('history.share'), url); }
  };
  const places = kept => (kept.order.length === 0 ? t('history.none') : kept.order.length === 1 ? t('history.place') : t('history.places', { n: kept.order.length }));
  const section = el('section', { class: 'history', 'aria-labelledby': 'history-title' },
    el('h2', { id: 'history-title' }, t('history.title')),
    el('ul', {}, trips.map(kept => el('li', {},
      el('p', { class: 'history-when' }, `${app.stationName(kept.station)} · ${dateText(kept.date)}`),
      el('p', { class: 'history-what' }, `${clockText(kept.arrive)}–${clockText(kept.depart % 1440)} · ${places(kept)}`,
        kept.order.length ? `: ${kept.order.map(id => app.placeName(id)).join(' · ')}` : ''),
      el('div', { class: 'history-buttons' },
        el('button', { class: 'plain', type: 'button', onclick: () => again(kept) }, t('history.again')),
        el('button', { class: 'plain', type: 'button', onclick: () => share(kept) }, icon('share'), t('history.share')))))),
    el('p', { class: 'history-note' }, t('history.note'), ' ',
      el('button', { class: 'link-button', type: 'button', onclick: () => { if (confirm(t('history.clearSure'))) { forgetTrips(); app.redraw(); } } }, t('history.clear'))));
  return section;
}

export const linkBar = (href, name, words) => el('a', { class: 'food-link', href },
  el('span', { class: 'food-link-node' }, icon(name)),
  el('span', {}, el('strong', {}, t(words)), el('small', {}, t(`${words}Why`))),
  icon('go'));

// Near the station (toilets, mosques, cash): a bar like the food one that opens a sheet. On Now.
export const essentialsLink = app => el('button', { class: 'food-link essentials-link', type: 'button', onclick: () => essentialsSheet(app) },
  el('span', { class: 'food-link-node' }, icon('pin')),
  el('span', {}, el('strong', {}, t('essentials.link')), el('small', {}, t('essentials.linkWhy'))),
  icon('go'));

// Food near the station: local menus, photos and directions. Also on Now (js/screen-now.js).
// in the demo it stays in the demo, so the food page sends nothing either
export const foodLink = href => linkBar(isDemo ? `${href}&demo=1` : href, 'restaurant', 'foodLink');

// Ask about Liwa: shown only once the server says it can answer (it needs a key; offline it cannot).
export function askLink() {
  const link = linkBar(`ask.html?lang=${language()}`, 'chat', 'askLink');
  link.hidden = true;
  askAvailable().then(yes => { link.hidden = !yes; });
  return link;
}
