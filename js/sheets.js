// The short lists that slide up over a screen.
import { el, icon } from './dom.js';
import { t, pick, dateText, language, lengthText } from './words.js';
import { RULES } from './rules.js';
import { tryPlace, comfyPlan } from './planner.js';
import { taxiEstimate } from './rides.js';
import { span, time } from './screen-day.js';
import { loadSources } from './data.js';
import { callLink, visitMessage, whatsappLink } from './messages.js';
import { now } from './clock.js';
import { alarmFile, alarmFileName } from './ics.js';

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
    const text = el('span', {}, el('strong', {}, pick(p.name)), el('small', {}, got.fits ? pick(p.what) : why(got.reason)));
    return el('li', {}, got.fits
      ? el('button', { class: 'pick', type: 'button', onclick: () => { picked(); change(got.order); } }, icon(p.kind), text, icon('plus'))
      : el('div', { class: 'pick no' }, icon(p.kind), text));
  });
}

export function placesSheet(app, change, replace = null) {
  const title = replace === null ? t('addTitle') : t('swapTitle', { place: app.placeName(app.order[replace]) });
  const box = app.sheet(title, el('ul', { class: 'picks' }, placeRows(app, change, { replace, picked: () => box.close() })));
}

// "Tell them you're coming": see the message, choose the language, then send it yourself.
export function tellSheet(app, place, at) {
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
    return cost ? `${t('taxis', { cost: span(cost) })}, ${t('estimate')}` : null;
  }
  if (p.flat) return `Dh ${p.flat}`;
  if (p.perDayFrom) return t('perDay', { low: p.perDayFrom, high: p.perDayTo ?? '' });
  return null;
}

// Every ride in rides.json for this station. To add one (say, a festival bus), add it to
// rides.json: nothing here needs to change. "planned" and "reported" are labelled as such.
export function ridesSheet(app) {
  const rides = app.data.rides.filter(r => r.stations.includes(app.form.station));
  const label = { planned: t('planned'), reported: t('reported') };
  app.sheet(t('book'),
    app.data.advice && el('p', { class: 'advice' }, pick(app.data.advice)),
    el('ul', { class: 'rides' }, rides.map(r => el('li', {},
      el('h3', {}, pick(r.name)),
      label[r.status] && el('span', { class: 'flag' }, label[r.status]),
      priceText(app, r) && el('p', {}, priceText(app, r)),
      el('div', { class: 'ride-links' },
        r.phone && el('a', { class: 'tell', href: callLink(r.phone) }, icon('phone'), t('callInstead', { phone: `\u2066${r.phone}\u2069` })),
        r.url && el('a', { class: 'tell', href: r.url, target: '_blank', rel: 'noopener' }, icon('go'), t('openSite'))),
      r.note && el('details', {}, el('summary', {}, t('goodToKnow')), el('p', {}, pick(r.note)))))));
}

// Where our facts come from, and when we checked them.
export async function factsSheet(app) {
  const { checked, drives } = app.data;
  const list = el('ul', { class: 'sources' });
  const row = (word, date, extra) => el('li', {}, el('strong', {}, t(word)), ' ', t('checkedOn', { date: dateText(date) }), extra && el('small', {}, extra));
  app.sheet(t('factsTitle'),
    el('ul', { class: 'facts' },
      row('factTrains', checked.trains), row('factPlaces', checked.places),
      row('factRides', checked.rides), row('factDrives', checked.drives, pick(drives.method))),
    el('p', {}, t('ourChoices', { pct: Math.round((drives.safetyFactor - 1) * 100), n: RULES.backBefore })),
    list);
  const sources = await loadSources().catch(() => []);
  list.append(...sources.map(s => el('li', { lang: 'en', dir: 'ltr' }, el('a', { href: s.url, target: '_blank', rel: 'noopener' }, s.name))));
}

// Alarms in the phone's own calendar, for when this app is closed. The file is made right here,
// with no network: nothing is sent anywhere.
export function alarmsSheet(app) {
  const { day } = app, from = day.stops.at(-1);
  const row = (at, word) => el('li', {}, el('span', { class: 'at' }, time(at)), el('span', {}, t(word)));
  const add = () => {
    const text = alarmFile({ trip: day.trip, leaveBy: day.leaveBy, from: from ? app.placeName(from.id) : '',
      gates: app.data.gatesClose, made: now(), lang: language() });
    const link = el('a', { href: URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' })), download: alarmFileName(day.trip) });
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    box.close();
    app.toast(t('alarmsMade'));
  };
  const box = app.sheet(t('alarmsTitle'),
    el('p', {}, t('alarmsWhy')),
    el('ol', { class: 'alarm-list' }, row(day.leaveBy - RULES.getReady, 'phase.ready'), row(day.leaveBy, 'phase.leave')),
    el('button', { class: 'big', type: 'button', onclick: add }, icon('bell'), t('addAlarms')),
    el('p', { class: 'quiet' }, t('alarmsNote')));
}
