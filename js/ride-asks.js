// "We need a ride off this train": a visitor taps once, and local drivers see how many people need a ride,
// train by train. Taxis come from about 65 km away, so a driver has to know before the train gets in.
// We send the day, the station, the train and how many people, nothing else. The secret number lets this phone
// change its mind; it is never shown. It books nothing. visits.py checks the same shape.
// In the demo (?demo=1) nothing is sent, and the counts are made up and say so.
import { el } from './dom.js';
import { t, pick, dateText, peopleText } from './words.js';
import { isDemo, load, save } from './store.js';
import { clockText, dubaiDate, dubaiMinutes } from './time.js';
import { newId } from './visits.js';
import { now } from './clock.js';
import { timetable } from './planner.js';

const DAY = 1440;
const GONE = 30; // minutes after a train gets in, when its row leaves the list

// made-up counts for the demo's Saturday: shown only with ?demo=1, under a label that says so
export const EXAMPLE_ASKS = [
  { station: 'liwa', date: '2026-12-19', train: 930, people: 11, cars: 4 },
  { station: 'liwa', date: '2026-12-19', train: 1005, people: 6, cars: 2 },
  { station: 'liwa', date: '2026-12-19', train: 1120, people: 3, cars: 1 },
];

// What a trip asks for. Only these four things leave the phone, beside the secret number in the address.
export const askOf = trip => ({ date: trip.date, station: trip.station, train: trip.arrive % DAY, people: trip.people });
const same = (a, b) => !!a && !!b && ['date', 'station', 'train', 'people'].every(k => a[k] === b[k]);

async function call(method, id, body) {
  if (isDemo) return true; // the demo talks to no server
  try {
    const response = await fetch(`api/rides/${id}`, {
      method, cache: 'no-store', signal: AbortSignal.timeout(6000),
      ...(body && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
    });
    return response.ok && (await response.json().catch(() => null))?.ok === true;
  } catch { return false; }
}

// Asking again for another train, or with more people, replaces the first ask: never counted twice.
export async function askRide(trip) {
  const id = load('rideAsk')?.id ?? newId(), ask = askOf(trip);
  if (!await call('PUT', id, ask)) return false;
  save('rideAsk', { id, ...ask });
  return true;
}

export async function takeBack() {
  const asked = load('rideAsk');
  if (asked && !await call('DELETE', asked.id)) return false;
  save('rideAsk', null);
  return true;
}

// Other trains, another day or more people: the old ask is wrong now, so drivers must stop seeing it.
// true if there was one and it is gone.
export async function dropOldAsk(trip) {
  const asked = load('rideAsk');
  return !!asked && !same(asked, askOf(trip)) && takeBack();
}

export async function getAsks() {
  if (isDemo) return { rides: EXAMPLE_ASKS, example: true };
  const response = await fetch('api/rides', { cache: 'no-store', signal: AbortSignal.timeout(6000) });
  const answer = await response.json();
  if (!answer.ok) throw new Error('no rides');
  return answer;
}

// The rows a driver can still use: trains in our timetable that have not been in for long, soonest first.
export function askRows(rides, at, runs = () => true) {
  const today = dubaiDate(at), minutes = dubaiMinutes(at, today);
  return (rides ?? []).filter(r => (r.date > today || (r.date === today && r.train + GONE >= minutes)) && runs(r))
    .sort((a, b) => a.date.localeCompare(b.date) || a.train - b.train);
}

// Is it a train in our timetable that day? Drivers are shown no others, so a visitor is never offered to ask for one.
export const knownTrain = (trains, { station, date, train }) => timetable(trains, station, date).arrive.includes(train);
export const canAsk = (trip, trains) => isDemo || knownTrain(trains, askOf(trip));

// For visitors, in "Get a ride".
export function askCard(trip) {
  const said = el('p', { class: 'ride-ask-said', role: 'status' }); // stays in the page, so a screen reader hears it change
  const button = el('button', { type: 'button', onclick: async () => {
    button.disabled = true;
    const ok = await (isOn() ? takeBack() : askRide(trip));
    button.disabled = false;
    draw(!ok);
    button.focus({ preventScroll: true });
  } });
  const isOn = () => same(load('rideAsk'), askOf(trip));
  const draw = failed => {
    const on = isOn();
    button.className = on ? 'plain' : 'big';
    button.textContent = on ? t('rideAsk.undo') : t('rideAsk.button', { people: peopleText(trip.people) });
    said.textContent = failed ? t('rideAsk.notSent') : on ? t('rideAsk.sent') : '';
  };
  draw(false);
  return el('section', { class: 'ride-ask', 'aria-labelledby': 'ride-ask-title' },
    el('h3', { id: 'ride-ask-title' }, t('rideAsk.title')),
    el('p', {}, t('rideAsk.lede', { time: `\u2066${clockText(trip.arrive)}\u2069` })),
    button, said,
    el('p', { class: 'ride-ask-note' }, t('rideAsk.note')));
}

// For drivers, on the page for businesses.
export function askBoard(answer, data) {
  const name = id => pick(data.stations.find(s => s.id === id)?.name ?? { en: id, ar: id });
  const runs = r => answer?.example || knownTrain(data.trains, r);
  const rows = askRows(answer?.rides, now(), runs);
  return el('section', { class: 'biz-wishes', id: 'rides', tabIndex: -1, 'aria-labelledby': 'rides-title' },
    el('h2', { id: 'rides-title' }, t('rideAsk.boardTitle')),
    answer?.example && el('p', { class: 'demo-tag' }, t('wish.example')),
    el('p', { class: 'quiet' }, t('rideAsk.boardWhy')),
    answer === null ? el('p', { class: 'quiet' }, t('wish.offline'))
      : rows.length === 0 ? el('p', { class: 'wish-none' }, t('rideAsk.none'))
        : el('ol', { class: 'wish-list' }, rows.slice(0, 12).map(r => el('li', {},
          el('strong', {}, t('rideAsk.row', { time: `\u2066${clockText(r.train)}\u2069`, station: name(r.station) })),
          el('span', {}, `${dateText(r.date)} · ${t(r.cars === 1 ? 'rideAsk.car' : r.cars === 2 ? 'rideAsk.carsTwo' : r.cars <= 10 ? 'rideAsk.carsFew' : 'rideAsk.cars', { n: r.cars })}`),
          el('b', { class: 'wish-n' }, peopleText(r.people))))));
}
