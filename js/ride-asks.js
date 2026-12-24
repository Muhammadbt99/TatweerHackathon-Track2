// "We need a ride off this train": a visitor taps once, and local drivers see how many people need a ride,
// train by train. Taxis come from about 65 km away, so a driver has to know before the train gets in.
// We send the day, the station, the train and how many people, nothing else. The secret number lets this phone
// change its mind; it is never shown. It books nothing. visits.py checks the same shape.
// In the demo (?demo=1) nothing is sent, and the counts are made up and say so.
import { el } from './dom.js';
import { t, pick, dateText, language, peopleText } from './words.js';
import { isDemo, load, save } from './store.js';
import { clockText, dubaiDate, dubaiMinutes } from './time.js';
import { newId } from './visits.js';
import { now } from './clock.js';
import { timetable } from './planner.js';
import { carsFor } from './rides.js';
import { RULES } from './rules.js';

const DAY = 1440;
const GONE = 30; // minutes after a train gets in, when its row leaves the list

// made-up counts for the demo's Saturday: shown only with ?demo=1, under a label that says so
export const EXAMPLE_ASKS = [
  { station: 'liwa', date: '2026-12-26', train: 930, people: 11, cars: 4 },
  { station: 'liwa', date: '2026-12-26', train: 1005, people: 6, cars: 2 },
  { station: 'liwa', date: '2026-12-26', train: 1120, people: 3, cars: 1 },
];

// What a trip asks for. Only these four things leave the phone, beside the secret number in the address.
export const askOf = trip => ({ date: trip.date, station: trip.station, train: trip.arrive % DAY, people: trip.people });
// The demo keeps nothing and sends nothing, so its ask travels in the link to the drivers' page: ride=2026-12-26.liwa.930.4
export const rideText = ({ date, station, train, people }) => [date, station, train, people].join('.');
export function readRide(text) {
  const found = /^(\d{4}-\d{2}-\d{2})\.([a-z0-9-]{1,40})\.(\d{1,4})\.(\d{1,2})$/.exec(text ?? '');
  if (!found) return null;
  const ask = { date: found[1], station: found[2], train: Number(found[3]), people: Number(found[4]) };
  return ask.train < DAY && ask.people >= 1 && ask.people <= 12 && !Number.isNaN(Date.parse(ask.date)) ? ask : null;
}
const sameTrain = (a, b) => !!a && !!b && ['date', 'station', 'train'].every(k => a[k] === b[k]);

// The example's rows with this phone's group counted in, as our server would count it.
export function withRide(rides, ask) {
  if (!ask) return rides;
  const cars = carsFor(ask.people, RULES.taxiSeats); // one group never shares
  if (!rides.some(r => sameTrain(r, ask))) return [...rides, { ...ask, cars }];
  return rides.map(r => (sameTrain(r, ask) ? { ...r, people: r.people + ask.people, cars: r.cars + cars } : r));
}

// The ask this phone has out: in the demo from the link, otherwise the one it sent.
function ownRide() {
  if (isDemo) return readRide(new URLSearchParams(location.search).get('ride'));
  const asked = load('rideAsk');
  return asked?.sent && !asked.gone ? asked : null;
}

const same = (a, b) => !!a && !!b && ['date', 'station', 'train', 'people'].every(k => a[k] === b[k]);

// 'ok', 'refused' (the server said no) or 'offline' (we cannot know whether it arrived)
async function call(method, id, body) {
  if (isDemo) return 'ok'; // the demo talks to no server
  try {
    const response = await fetch(`api/rides/${id}`, {
      method, cache: 'no-store', signal: AbortSignal.timeout(6000),
      ...(body && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
    });
    if (response.ok && (await response.json().catch(() => null))?.ok === true) return 'ok';
    return response.status >= 400 && response.status < 500 ? 'refused' : 'offline';
  } catch { return 'offline'; }
}

// One at a time: a slow "take it back" must never land on top of a new ask.
let last = Promise.resolve();
const inTurn = job => (last = last.then(job, job));

// What this phone keeps: { id, ...ask, sent, gone }. The secret number is kept before anything is sent, so a
// second try after a lost answer replaces the first ask and the group is never counted twice.
// `sent`: the server said yes. `gone`: to be taken back, as soon as there is a connection.
export const askRide = trip => inTurn(async () => {
  const kept = load('rideAsk'), ask = { id: kept?.id ?? newId(), ...askOf(trip) };
  save('rideAsk', { ...ask, sent: false });
  const { id, ...body } = ask;
  const said = await call('PUT', id, body);
  if (said === 'ok') save('rideAsk', { ...ask, sent: true });
  // refused, so nothing new is there; an older ask with this number still is, and has to go
  if (said === 'refused') save('rideAsk', kept ? { ...kept, gone: true } : null);
  return said;
});

export const takeBack = () => inTurn(async () => {
  const asked = load('rideAsk');
  if (!asked) return 'ok';
  if (!isDemo && asked.date < dubaiDate(now())) { save('rideAsk', null); return 'ok'; } // its day is over: the server forgets it too
  save('rideAsk', { ...asked, gone: true });
  const said = await call('DELETE', asked.id);
  if (said !== 'offline') save('rideAsk', null);
  return said;
});

// Other trains, another day or more people: the old ask is wrong now, so drivers must stop seeing it. Also
// finishes a "take it back" that had no connection. true if a coming ride was taken back because the trip changed.
export async function dropOldAsk(trip) {
  const asked = load('rideAsk');
  if (!asked) return false;
  const over = asked.date < dubaiDate(now()), changed = !!trip && !asked.gone && !same(asked, askOf(trip));
  if (!over && !asked.gone && !changed) return false;
  return (await takeBack()) === 'ok' && changed && !over;
}

export async function getAsks() {
  if (isDemo) return { rides: withRide(EXAMPLE_ASKS, ownRide()), example: true };
  const response = await fetch('api/rides', { cache: 'no-store', signal: AbortSignal.timeout(6000) });
  const answer = await response.json();
  if (!answer.ok) throw new Error('no rides');
  return answer;
}

// The rows a driver can still use: trains in our timetable that have not been in for long, soonest first.
export function askRows(rides, at, runs = () => true) {
  return (rides ?? []).filter(r => stillUseful(r, at) && runs(r))
    .sort((a, b) => a.date.localeCompare(b.date) || a.train - b.train);
}

// Every train into Liwa on a date, from `after` minutes on, with what was asked: nobody asking is news to a driver too.
export function driverRows(rides, trains, date, after = 0) {
  const asked = new Map((rides ?? []).filter(r => r.station === 'liwa' && r.date === date).map(r => [r.train, r]));
  return timetable(trains, 'liwa', date).arrive.filter(train => train + GONE >= after)
    .map(train => asked.get(train) ?? { station: 'liwa', date, train, people: 0, cars: 0 });
}
export const carsText = n => t(n === 1 ? 'rideAsk.car' : n === 2 ? 'rideAsk.carsTwo' : n <= 10 ? 'rideAsk.carsFew' : 'rideAsk.cars', { n });

// Asks again each time it is called. A lost signal keeps the last good numbers, and when they were read.
export function askFeed(show, ask = getAsks) {
  let state = { answer: null, at: null, stale: false };
  return async () => {
    try { state = { answer: await ask(), at: now(), stale: false }; } catch { state = { ...state, stale: !!state.answer }; }
    show(state);
  };
}

// Is it a train in our timetable that day? Drivers are shown no others, so a visitor is never offered to ask for one.
export const knownTrain = (trains, { station, date, train }) => timetable(trains, station, date).arrive.includes(train);
const stillUseful = ({ date, train }, at) => { const today = dubaiDate(at); return date > today || (date === today && train + GONE >= dubaiMinutes(at, today)); };
export const canAsk = (trip, trains) => isDemo || (knownTrain(trains, askOf(trip)) && stillUseful(askOf(trip), now()));

// For visitors, in "Get a ride".
export function askCard(trip, trains) {
  const said = el('p', { class: 'ride-ask-said', role: 'status' }); // stays in the page, so a screen reader hears it change
  let on = false; // what the button says now: the tap does that, whatever another tab did meanwhile
  const button = el('button', { type: 'button', onclick: async () => {
    button.disabled = true;
    const answer = await (on ? takeBack() : askRide(trip));
    button.disabled = false;
    draw(answer);
    button.focus({ preventScroll: true });
  } });
  // A new tab, so the trip stays open here. The demo's link carries the ask, and which demo day it is.
  const long = new URLSearchParams(location.search).get('day') === 'long' ? 'long' : '';
  const shown = knownTrain(trains, askOf(trip)) && stillUseful(askOf(trip), now()); // drivers see only real trains
  const see = el('a', { class: 'link ride-ask-see', target: '_blank', rel: 'noopener',
    href: `business.html?lang=${language()}${isDemo ? `&demo=1&ride=${rideText(askOf(trip))}${long ? `&day=${long}` : ''}` : ''}#rides` }, t('rideAsk.see'));
  const draw = answer => {
    const asked = load('rideAsk');
    on = !!asked?.sent && !asked.gone && same(asked, askOf(trip));
    see.hidden = !on || !shown;
    button.className = on ? 'plain' : 'big';
    button.textContent = on ? t('rideAsk.undo') : t('rideAsk.button', { people: peopleText(trip.people) });
    said.textContent = answer === 'offline' ? t(asked?.gone ? 'rideAsk.later' : 'rideAsk.notSent')
      : answer === 'refused' ? t('rideAsk.refused') : asked?.gone ? t('rideAsk.stillThere') : on ? t(isDemo ? 'rideAsk.sentDemo' : 'rideAsk.sent') : '';
  };
  draw();
  return el('section', { class: 'ride-ask', 'aria-labelledby': 'ride-ask-title' },
    el('h3', { id: 'ride-ask-title' }, t('rideAsk.title')),
    el('p', {}, t('rideAsk.lede', { time: `\u2066${clockText(trip.arrive)}\u2069` })),
    button, said, see,
    el('p', { class: 'ride-ask-note' }, t('rideAsk.note')));
}

// For drivers, on the page for businesses.
export function askBoard({ answer, at, stale }, data) {
  const name = id => pick(data.stations.find(s => s.id === id)?.name ?? { en: id, ar: id });
  const mine = ownRide();
  const runs = r => (answer?.example && !sameTrain(r, mine)) || knownTrain(data.trains, r);
  const today = dubaiDate(now()), asked = askRows(answer?.rides, now(), runs);
  // today's trains nobody asked for are listed too: an empty card looked broken
  const quiet = answer?.example ? [] : driverRows([], data.trains, today, dubaiMinutes(now(), today)).filter(r => !asked.some(a => sameTrain(a, r)));
  const rows = [...asked, ...quiet].sort((a, b) => a.date.localeCompare(b.date) || a.train - b.train);
  return el('section', { class: 'biz-wishes', id: 'rides', tabIndex: -1, 'aria-labelledby': 'rides-title' },
    el('h2', { id: 'rides-title' }, t('rideAsk.boardTitle')),
    answer?.example && el('p', { class: 'demo-tag' }, t('wish.example')),
    el('p', { class: 'quiet' }, t('rideAsk.boardWhy')),
    answer && !answer.example && el('p', { class: `ride-checked${stale ? ' stale' : ''}` }, t(stale ? 'rideAsk.stale' : 'rideAsk.checked', { time: `\u2066${clockText(dubaiMinutes(at, dubaiDate(at)))}\u2069` })),
    answer === null ? el('p', { class: 'quiet' }, t('wish.offline'))
      : rows.length === 0 ? el('p', { class: 'wish-none' }, t('rideAsk.noTrains'))
        : el('ol', { class: 'wish-list' }, rows.map(r => el('li', { class: sameTrain(r, mine) ? 'mine' : null },
          el('strong', {}, t('rideAsk.row', { time: `\u2066${clockText(r.train)}\u2069`, station: name(r.station) })),
          el('span', {}, `${dateText(r.date)} · ${r.people ? carsText(r.cars) : t('rideAsk.nobody')}`),
          sameTrain(r, mine) && el('span', { class: 'ride-mine' }, t('rideAsk.mine', { people: peopleText(mine.people) })),
          r.people > 0 && el('b', { class: 'wish-n' }, peopleText(r.people))))),
    el('a', { class: 'link biz-jump', href: `drivers.html?lang=${language()}${isDemo ? '&demo=1' : ''}` }, t('drivers.home')));
}
