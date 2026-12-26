// Home: what Qadimoon is, and two doors in: people who are coming, and people who welcome them.
import { essentialsSheet } from './sheets.js';
import { el, icon } from './dom.js';
import { t, language, dateText } from './words.js';
import { clockText, dubaiDate } from './time.js';
import { now } from './clock.js';
import { isDemo } from './store.js';
import { finjan } from './screen-train.js';
import { eventNames } from './screen-day.js';
import { askAvailable } from './ask.js';
import { pastTrips, forgetTrips, tripLink } from './trips.js';
import { save } from './store.js';
import { copySheet } from './messages.js';
import { backByCard } from './back-by.js';
import { savedLink } from './saved-plan.js';

// No "install the app" bar from Chrome over the page.
addEventListener('beforeinstallprompt', event => event.preventDefault());

// The words in the sky: the Arabic name and what it means, then what it does.
export function homeSky() {
  // sky-name: hidden in Arabic (css/home.css), where the name needs no explanation
  return [el('p', { class: 'sky-small sky-name' }, el('span', { lang: 'ar' }, t('appName', {}, 'ar')), ' ', t('brandMeans')),
    el('p', { class: 'sky-big sky-tag in' }, t('tagline'))];
}

// One door: a big link with an icon, a name and one plain sentence.
const door = (kind, href, node, word, why) => el('a', { class: `door ${kind}`, href },
  el('span', { class: 'door-node' }, icon(node)),
  el('span', { class: 'door-art', 'aria-hidden': 'true' }, icon(node)),
  el('span', { class: 'door-words' }, el('strong', {}, t(word)), el('small', {}, t(why))),
  icon('go'));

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
    !app.day && backByCard(), // with a day under way it is on Now
    tripCard(app),
    showsApp() && el('button', { class: 'app-link', type: 'button', onclick: () => androidApp(app) }, icon('get'), el('span', {}, t('android.open'))),
    el('h2', { class: 'sr' }, t('doorsTitle')),
    el('ul', { class: 'doors' },
      el('li', {}, door('visit', '#way', 'pin', 'doorVisit', 'doorVisitWhy')),
      el('li', {}, door('owner', `business.html?${lang}`, 'board', 'doorOwner', 'doorOwnerWhy'))),
    el('button', { class: 'live-here', type: 'button', onclick: () => liveHere(app) }, icon('home'), el('span', {}, t('liveHere.title')), icon('go')),
    el('ul', { class: 'home-foot' }, el('li', {}, el('a', { href: `food.html?${lang}${isDemo ? '&demo=1' : ''}` }, icon('restaurant'), t('foodLink'))),
      el('li', {}, el('a', { href: `taxi.html?${lang}` }, icon('taxi'), t('taxi.short'))),
      savedLink(app)),
    askLink(),
    history(app));
}

// The Android app opens this same website full screen (android/), so there is nothing to offer inside it, or on an iPhone.
// The app says who it is only to the first page it opens, so that is remembered while it stays open.
const inApp = () => {
  const came = document.referrer.startsWith('android-app://org.technebula.qadimoon');
  try { if (came) sessionStorage.inApp = '1'; return came || sessionStorage.inApp === '1'; } catch { return came; }
};
const showsApp = () => !inApp() && !matchMedia('(display-mode: standalone)').matches && !/iPhone|iPad/.test(navigator.userAgent);
function androidApp(app) {
  app.redoSheet = () => androidApp(app);
  app.sheet(t('android.title'), el('div', { class: 'get-app' },
    el('p', {}, t('android.what')),
    el('a', { class: 'big', href: 'app/Qadimoon.apk', download: 'Qadimoon.apk' }, t('android.get')),
    el('p', { class: 'small' }, t('android.allow'))));
}

// "I live here": a short list, not a page of its own.
function liveHere(app) {
  const lang = `lang=${language()}`, today = dubaiDate(now()), names = eventNames(app, 'liwa', today);
  app.redoSheet = () => liveHere(app); // in the other language, if it changes while open
  app.sheet(t('liveHere.title'), el('ul', { class: 'home-links' }, [[`local.html?${isDemo ? 'demo=1&' : ''}${lang}`, 'liveHere.train', 'train'],
    [`car.html?${lang}`, 'car.title', 'cafe'], [`taxi.html?${lang}`, 'taxi.title', 'car'], [`together.html?${lang}`, 'together.link', 'board']]
    .map(([href, words, name]) => el('li', {}, el('a', { href }, icon(name), el('span', {}, t(words)))))),
  names.length ? el('section', { class: 'events' }, el('h3', {}, t('liveHere.today')), el('ul', {}, names.map(n => el('li', {}, n)))) : '');
}

// Past trips, kept only on this phone (js/trips.js). One tap plans the same places again, from today.
function history(app) {
  const trips = pastTrips();
  if (!trips.length) return null;
  const again = kept => {
    const form = { ...app.form, station: kept.station, date: dubaiDate(now()), arrive: clockText(kept.arrive), depart: clockText(kept.depart % 1440) };
    Object.assign(form, { by: kept.by ?? '', start: kept.start ?? '' });
    app.form = form;
    app.fitTimes();
    app.saveForm();
    app.setOrder(kept.order);
    app.setGoal(null); // the same places as last time, and no others
    const trip = app.trip();
    if (trip) { app.planFor = app.keyOf(trip); save('planFor', app.planFor); }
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
    el('p', { class: 'history-note' },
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
