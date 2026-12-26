// Help on the Now screen: the UAE's emergency numbers, what to do if you miss the train home, and phrases to
// show a seller, and the day to show a driver. All works with no signal: the numbers and phrases are here, the trains and stays are in our data.
import { el, icon } from './dom.js';
import { t, tripWords, pick, language, peopleText, phoneShown } from './words.js';
import { now } from './clock.js';
import { dubaiMinutes } from './time.js';
import { comfyPlan } from './planner.js';
import { backEarly, goesBack } from './rules.js';
import { callLink } from './messages.js';
import { rescueLink } from './before-sand.js';
import { whereButton } from './where-am-i.js';
import { nextTrain, statusAt } from './live.js';
import { taxiOf } from './rides.js';
import { time, nextDay } from './screen-day.js';

// The UAE's own numbers: police, ambulance, civil defence (fire). Free from any phone, also without a SIM.
export const EMERGENCY = [['police', '999'], ['ambulance', '998'], ['fire', '997']];

export function emergencyCard(app) {
  return el('section', { class: 'emergency', 'aria-labelledby': 'emergency-title' },
    el('h2', { id: 'emergency-title' }, t('help.emergency')),
    el('ul', {}, EMERGENCY.map(([what, number]) => el('li', {},
      el('a', { href: callLink(number) },
        el('strong', {}, number), ' ', el('span', {}, t(`help.${what}`)))))), whereButton(app));
}

// If you miss the train home: the next train (tomorrow's, after the last one), somewhere to stay near the
// station with a number to call, and the taxi and Etihad Rail numbers. Open by itself once the train is at risk.
export function missCard(app) {
  const { trip } = app.day;
  const next = nextTrain(app.data.trains, trip.station, trip.date, trip.depart);
  const stays = app.data.places.filter(p => p.kind === 'hotel' && p.nearestStation === trip.station && p.phone);
  const taxi = taxiOf(app.data.rides, trip.station);
  return el('details', { class: 'miss-card' },
    el('summary', {}, icon('train'), t('help.missTitle', { time: time(trip.depart) })),
    el('ol', {},
      el('li', {}, next ? [t('help.next', { time: time(next.at) }), nextDay(next.at)] : t('help.noNext')),
      ...stays.map(p => el('li', {}, t('help.stay', { place: pick(p.name).replace(/\s*\(.*\)$/, '') }), ' ',
        el('a', { href: callLink(p.phone) }, icon('phone'), t('help.callStay')))),
      taxi?.phone && el('li', {}, t('help.taxi'), ' ', el('a', { href: callLink(taxi.phone) }, icon('phone'), el('span', { dir: 'ltr' }, phoneShown(taxi.phone)))),
      app.data.railPhone && el('li', {}, t('help.ticket'), ' ', el('a', { href: callLink(app.data.railPhone) }, icon('phone'), el('span', { dir: 'ltr' }, phoneShown(app.data.railPhone))))));
}

// For whoever drives, or has dunes in the day. "Don't keep pressing": BlueRex Offroad Rescue, in Gulf News, 13 Sep 2026.
export function stuckCard() {
  return el('details', { class: 'miss-card stuck-card' },
    el('summary', {}, icon('car'), t('help.stuckTitle')),
    el('ol', {}, el('li', {}, t('help.stuckSpin')), el('li', {}, t('help.stuckHurt')), el('li', {}, t('help.stuckFree'), ' ', rescueLink())));
}

// Phrases to show a seller: the other language large, so the seller can read it, and yours small under it.
const PHRASES = [
  ['السلام عليكم', 'Hello'],
  ['بكم هذا؟', 'How much is this?'],
  ['ممكن أتذوق؟', 'Can I taste it?'],
  ['هل هذا من مزرعتكم؟', 'Is this from your farm?'],
  ['كيلو واحد، لو سمحت', 'One kilo, please'],
  ['هل أستطيع الدفع بالبطاقة؟', 'Can I pay by card?'],
  ['ممكن تغلّفه؟ عندي مشوار طويل', 'Can you wrap it? I have a long trip home'],
  ['هل يوجد مدخل بلا درج؟', 'Is there a way in with no steps?'],
  ['أين أقرب مسجد؟', 'Where is the nearest mosque?'],
  ['ممكن تطلب لي تاكسي؟', 'Can you call me a taxi?'],
  ['شكرًا جزيلًا', 'Thank you very much'],
];
export const phrases = () => PHRASES.map(([ar, en]) => (language() === 'ar' ? { show: en, mine: ar, dir: 'ltr', lang: 'en' } : { show: ar, mine: en, dir: 'rtl', lang: 'ar' }));

export function phrasesSheet(app) {
  app.redoSheet = () => phrasesSheet(app); // in the other language, if it changes while open
  app.sheet(t('help.phrasesTitle'),
    el('p', { class: 'quiet' }, t('help.phrasesWhy')),
    el('ul', { class: 'phrases' }, phrases().map(p => el('li', {},
      el('strong', { lang: p.lang, dir: p.dir }, p.show), el('span', {}, p.mine)))));
}

export const phrasesLink = app => el('button', { class: 'food-link phrases-link', type: 'button', onclick: () => phrasesSheet(app) },
  el('span', { class: 'food-link-node' }, icon('chat')),
  el('span', {}, el('strong', {}, t('help.phrasesTitle')), el('small', {}, t('help.phrasesWhy'))),
  icon('go'));

// The day for a driver to read: where to go next, and when to be back at the station. Like the phrases, the
// other language is large and yours is small under it. On Now, the places you have already left are gone from it.
export function driverDay(app) {
  if (app.screen === 'now' && app.day) {
    const { trip, stops } = app.day;
    const { leg, riding } = statusAt(app.day, dubaiMinutes(now(), trip.date));
    return { trip, stops: stops.slice(riding ? leg - 1 : leg) }; // on the way there still counts
  }
  const trip = app.trip(), plan = trip && comfyPlan(trip, app.order, app.data.plan);
  return plan?.ok && plan.stops.length ? { trip, stops: plan.stops } : null;
}

export function driverSheet(app) {
  const day = driverDay(app);
  if (!day) return;
  app.redoSheet = () => driverSheet(app); // in the other language, if it changes while open
  const { trip, stops } = day, mine = language(), theirs = mine === 'ar' ? 'en' : 'ar';
  const name = (list, id, lang) => pick(list.find(x => x.id === id)?.name, lang) || id;
  const backBy = trip.depart - backEarly(trip);
  const late = app.screen === 'now' && app.day && dubaiMinutes(now(), trip.date) > backBy; // that time has gone: just hurry
  const both = words => [el('strong', { lang: theirs, dir: theirs === 'ar' ? 'rtl' : 'ltr' }, words(theirs)), el('span', {}, words(mine))];
  app.sheet(t('driver.title'), el('div', { class: 'driver-card' },
    stops.length > 0 && el('p', {}, both(lang => t('driver.go', {}, lang))),
    stops.length > 0 && el('ol', {}, stops.map(s => el('li', {},
      el('span', { class: 'at' }, time(s.begin)), el('div', {}, both(lang => name(app.data.places, s.id, lang)))))),
    el('div', { class: 'driver-back' },
      goesBack(trip) && el('p', {}, both(lang => tripWords(trip, late ? 'driver.backNow' : 'driver.back', { station: name(app.data.stations, trip.station, lang), time: time(backBy) }, lang))),
      el('p', {}, both(lang => `${peopleText(trip.people, lang)}. ${tripWords(trip, 'driver.train', { time: time(trip.depart) }, lang)}`)))));
}

// "Low battery?": what gets you home, on one screen, to photograph with another phone or copy on paper. It stays
// after the train has gone, with the next train and somewhere to stay. The other language is there for whoever helps you.
export function batterySheet(app) {
  app.redoSheet = () => batterySheet(app); // in the other language, if it changes while open
  const { trip, stops, leaveBy } = app.day, mine = language(), theirs = mine === 'ar' ? 'en' : 'ar', at = dubaiMinutes(now(), trip.date);
  const both = words => [el('strong', { lang: mine }, words(mine)), el('span', { lang: theirs, dir: theirs === 'ar' ? 'rtl' : 'ltr' }, words(theirs))];
  const name = lang => pick(app.data.stations.find(s => s.id === trip.station)?.name, lang);
  // by road the words are the bus's own, and a taxi only has the time to head home
  const roadWord = { leave: 'leaveForTrain', back: 'backAt', train: 'trainHome' }, rail = !trip.by;
  const row = (minutes, key) => el('li', {}, el('span', { class: 'at' }, time(minutes), nextDay(minutes)), el('div', {}, both(lang => (rail ? t(`battery.${key}`, { station: name(lang) }, lang) : tripWords(trip, roadWord[key], {}, lang)))));
  const gone = at >= trip.depart, next = gone && rail && nextTrain(app.data.trains, trip.station, trip.date, at);
  const stay = gone && app.data.places.find(p => p.kind === 'hotel' && p.nearestStation === trip.station && p.phone);
  const taxi = taxiOf(app.data.rides, trip.station);
  const call = (number, words) => number && el('li', {}, el('a', { class: 'at', href: callLink(number), dir: 'ltr' }, phoneShown(number)), el('div', {}, both(words)));
  app.sheet(t('battery.title'), el('p', { class: 'quiet' }, t('battery.how')), el('div', { class: 'driver-card battery-card' }, el('ol', {},
    !gone && goesBack(trip) && stops.length > 0 && at < leaveBy && row(leaveBy, 'leave'),
    !gone && goesBack(trip) && row(trip.depart - backEarly(trip), 'back'),
    !gone && row(trip.depart, 'train'),
    next && row(next.at, 'next'),
    call(stay?.phone, lang => t('battery.stay', { place: pick(stay.name, lang).replace(/\s*\(.*\)$/, '') }, lang)),
    call(taxi?.phone, lang => t('battery.taxi', {}, lang)),
    rail && call(app.data.railPhone, lang => t('battery.rail', {}, lang)),
    call(EMERGENCY[0][1], lang => t('help.police', {}, lang)))));
}

export const batteryLink = app => el('button', { class: 'food-link battery-link', type: 'button', onclick: () => batterySheet(app) },
  el('span', { class: 'food-link-node' }, icon('phone')),
  el('span', {}, el('strong', {}, t('battery.title')), el('small', {}, t('battery.why'))),
  icon('go'));

export const driverLink = app => el('button', { class: 'food-link driver-link', type: 'button', onclick: () => driverSheet(app) },
  el('span', { class: 'food-link-node' }, icon('car')),
  el('span', {}, el('strong', {}, t('driver.title')), el('small', {}, t('driver.why'))),
  icon('go'));
