// The short lists that slide up over a screen.
import { el, icon } from './dom.js';
import { t, pick, language, lengthText, phoneShown } from './words.js';
import { RULES } from './rules.js';
import { tryPlace, comfyPlan } from './planner.js';
import { taxiEstimate } from './rides.js';
import { span, time } from './screen-day.js';
import { callLink, visitMessage, whatsappLink } from './messages.js';
import { now } from './clock.js';
import { alarmFile, alarmFileName, googleLink } from './ics.js';
import { whereToEat } from './eat.js';
import { eatList, distanceText } from './eat-view.js';
import { nearStation } from './essentials.js';
import { mapLink } from './eat.js';
import { askCard, canAsk } from './ride-asks.js';

// Places you could add, or swap in at position `replace`. The ones that fit come first.
// `picked` runs before the change (the sheet closes). `fitting`: only the ones that fit, at most that many.
export function placeRows(app, change, { replace = null, picked = () => {}, fitting = 0 } = {}) {
  const trip = app.trip();
  const why = r => {
    const known = { closed: t('closedThen'), unknownDrive: t('farAway'), full: t('full') }[r.type];
    if (known) return known;
    // "4 min too long" alone looks wrong beside "51 min to spare": show both sides of the swap.
    if (r.extra != null && r.spare != null) return t('tooShortBy', { extra: lengthText(r.extra), spare: lengthText(r.spare) });
    return t('tooShort', { n: r.short });
  };
  let rows = app.data.places
    .filter(p => p.status !== 'closed' && !app.order.includes(p.id))
    .map(p => ({ p, got: tryPlace(trip, app.order, p.id, app.data.plan, replace) }))
    .sort((a, b) => b.got.fits - a.got.fits || (a.got.reason?.short ?? 9999) - (b.got.reason?.short ?? 9999));
  if (fitting) rows = rows.filter(r => r.got.fits).slice(0, fitting);
  return rows.map(({ p, got }) => {
    const text = el('span', {}, el('strong', { dir: 'auto' }, pick(p.name)), el('small', {}, got.fits ? pick(p.what) : why(got.reason)));
    return el('li', {}, got.fits
      ? el('button', { class: 'pick', type: 'button', onclick: () => { picked(); change(got.order); } }, icon(p.kind), text, icon('plus'))
      : el('div', { class: 'pick no' }, icon(p.kind), text));
  });
}

export function placesSheet(app, change, replace = null) {
  app.redoSheet = () => placesSheet(app, change, replace); // in the other language, if it changes while open
  const title = replace === null ? t('addTitle') : t('swapTitle', { place: app.placeName(app.order[replace]) });
  const box = app.sheet(title, el('ul', { class: 'picks' }, placeRows(app, change, { replace, picked: () => box.close() })));
}

// "Tell them you're coming": see the message, choose the language, then send it yourself.
export function tellSheet(app, place, at) {
  app.redoSheet = () => tellSheet(app, place, at); // in the other language, if it changes while open
  const text = el('p', { class: 'message' });
  const send = el('a', { class: 'big', target: '_blank', rel: 'noopener' }, t('openWhatsApp'));
  const use = lang => {
    const message = visitMessage(place, app.trip(), at, lang);
    text.textContent = message;
    text.lang = lang;
    text.dir = lang === 'ar' ? 'rtl' : 'ltr';
    send.href = whatsappLink(place.whatsapp, message);
    choices.forEach((b, i) => b.setAttribute('aria-pressed', String(['ar', 'en'][i] === lang)));
  };
  const choices = ['ar', 'en'].map(lang => el('button', { type: 'button', lang, onclick: () => use(lang) }, lang === 'ar' ? 'العربية' : 'English'));
  use(language());
  app.sheet(pick(place.name), el('div', { class: 'chips two' }, choices), text, send, el('p', { class: 'quiet' }, t('tellIntro')));
}

function priceText(app, ride) {
  const p = ride.price;
  if (!p) return null;
  if (ride.kind === 'taxi') {
    const trip = app.trip(), plan = trip && comfyPlan(trip, app.order, app.data.plan);
    const cost = plan?.ok && taxiEstimate(trip, plan, app.data.rides, app.data.drives.km);
    return cost ? `${t('taxis', { cost: span(cost) })}${t('comma')}${t('estimate')}` : null;
  }
  if (p.flat) return `Dh ${p.flat}`;
  if (p.perDayFrom) return t('perDay', { low: p.perDayFrom, high: p.perDayTo ?? '' });
  return null;
}

// Every ride in rides.json for this station, one line each: the name, the price we expect, and one button
// to call (or the website when there is no number). To add a ride, add it to rides.json.
export function ridesSheet(app) {
  app.redoSheet = () => ridesSheet(app); // in the other language, if it changes while open
  const rides = app.data.rides.filter(r => r.stations.includes(app.form.station));
  app.sheet(t('book'),
    app.data.advice && el('p', { class: 'advice' }, pick(app.data.advice)),
    app.trip() && canAsk(app.trip(), app.data.trains) && askCard(app.trip()),
    el('ul', { class: 'rides' }, rides.map(r => el('li', {},
      el('div', { class: 'ride-what' },
        el('h3', { dir: 'auto' }, pick(r.name)),
        priceText(app, r) && el('p', { class: 'ride-price' }, priceText(app, r))),
      r.phone
        ? el('a', { class: 'ride-call', href: callLink(r.phone) }, icon('phone'), el('span', { dir: 'ltr' }, phoneShown(r.phone)))
        : r.url ? el('a', { class: 'ride-call quiet-call', href: r.url, target: '_blank', rel: 'noopener' }, icon('go'), t('openSite'))
        : el('span', { class: 'ride-app' }, t('inTheirApp'))))));
}

// Where to eat near the station: our own checked places and the map's, nearest first. Each one opens in the
// phone's maps app; ours with a number can be called.
export function eatSheet(app) {
  app.redoSheet = () => eatSheet(app); // in the other language, if it changes while open
  const station = app.data.stations.find(s => s.id === app.form.station);
  const list = station ? whereToEat(app.data, station) : [];
  app.sheet(t('eat.title'),
    list.length === 0 ? el('p', { class: 'quiet' }, t('eat.none')) : eatList(list),
    el('a', { class: 'link eat-food icon-link', href: `food.html?station=${station?.id ?? 'liwa'}` }, icon('restaurant'), t('food.title')));
}

// Near the station: toilets, a mosque, cash, a pharmacy, a clinic and fuel, the nearest few of each, from the map.
// A kind the map has nothing for is left out, and the sheet says the map may not have everything.
export function essentialsSheet(app) {
  app.redoSheet = () => essentialsSheet(app); // in the other language, if it changes while open
  const station = app.data.stations.find(s => s.id === app.form.station);
  const groups = station ? nearStation(app.data.essentials, station) : [];
  app.sheet(t('essentials.title'),
    groups.length === 0 ? el('p', { class: 'quiet' }, t('essentials.none')) : el('div', { class: 'essentials' },
      ...groups.map(g => el('section', { class: `essential ${g.kind}` },
        el('h3', {}, t(`essentials.kind.${g.kind}`)),
        el('ul', { class: 'eat' }, g.places.map(p => el('li', {},
          el('div', { class: 'eat-what' },
            el('h4', { dir: 'auto' }, p.name ? pick(p.name) : t(`essentials.one.${g.kind}`)),
            el('p', {}, distanceText(p.km))),
          el('div', { class: 'eat-go' },
            el('a', { class: 'eat-map', href: mapLink(p), target: '_blank', rel: 'noopener' }, t('eat.map'))))))))),
    el('p', { class: 'quiet essentials-note' }, t('essentials.note')));
}

// Alarms in the phone's own calendar, for when this app is closed. The file is made right here,
// with no network: nothing is sent anywhere.
export function alarmsSheet(app) {
  app.redoSheet = () => alarmsSheet(app); // in the other language, if it changes while open
  const { day } = app, from = day.stops.at(-1);
  const row = (at, word) => el('li', {}, el('span', { class: 'at' }, time(at)), el('span', {}, t(word)));
  const facts = { trip: day.trip, leaveBy: day.leaveBy, from: from ? app.placeName(from.id) : '', gates: app.data.gatesClose, lang: language() };
  // A computer (a mouse, no touch) gets Google Calendar in a new tab; a phone gets the calendar file,
  // which it opens in its own calendar app.
  const computer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const add = () => {
    if (computer) {
      window.open(googleLink(facts), '_blank', 'noopener');
      box.close();
      return;
    }
    const text = alarmFile({ ...facts, made: now() });
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (ios) {
      // Safari on an iPhone shows "Add to Calendar" for a calendar file opened in place, not for a download
      location.href = `data:text/calendar;charset=utf-8,${encodeURIComponent(text)}`;
      box.close();
      return;
    }
    const link = el('a', { href: URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' })), download: alarmFileName(day.trip) });
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    box.close();
    app.toast(t('alarmsMade'));
  };
  const box = app.sheet(t('alarmsTitle'),
    el('p', {}, t('alarmsWhy')),
    el('ol', { class: 'alarm-list' }, row(day.leaveBy - RULES.getReady, 'phase.ready'), row(day.leaveBy, 'phase.leave')),
    el('button', { class: 'big', type: 'button', onclick: add }, icon('bell'), t(computer ? 'addGoogle' : 'addAlarms')),
    el('p', { class: 'quiet' }, t(computer ? 'alarmsNoteGoogle' : 'alarmsNote')));
}
