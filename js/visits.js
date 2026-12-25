// The Visitor Board's rules: what a visitor sends to a cafe, and how the cafe's board sorts it.
// Pure functions again, like the planner. visits.py checks the same things on the server.
//
// A "visit" is all that is ever sent: no name, no phone number, no location.
// { id, place, date, people, expected, trainIn, trainHome, demo }, with times in minutes.
// demo: true is a pretend visit. In ?demo=1 it never leaves the browser; on our server it is an audience
// tap from join.html, which needs the owner's QR code, shows on the board and never counts.

import { DAY, addDays, dubaiDate, dubaiMinutes } from './time.js';
import { RULES } from './rules.js';
import { driveMinutes, timePlan, timetable } from './planner.js';

const DAY_ENDS = 4 * 60;     // a cafe's day ends at 4 in the morning, so 00:30 is still "tonight"
const ANY_MINUTE = 10;       // this many minutes after the expected time we still say "any minute"
export const NOT_COMING = 60; // after this many, the line moves down, and can be cleared from the board
const MOST_PEOPLE = 12;      // the same as on the My train screen
export const ON_TIME = 20;   // minutes either side of the expected time that count as on time (claim 1). visits.py checks the same.

// ---------- the cafe's clock ----------

export function cafeDay(date, minutes) {
  const days = Math.floor((minutes - DAY_ENDS) / DAY);
  return { date: addDays(date, days), minutes: minutes - days * DAY };
}

export function cafeNow(ms) {
  const date = dubaiDate(ms);
  return cafeDay(date, dubaiMinutes(ms, date));
}

// ---------- one visit ----------

// A long random number. Whoever knows it can change or cancel the visit, so it stays on this phone.
export const newId = () => [...crypto.getRandomValues(new Uint8Array(16))].map(n => n.toString(16).padStart(2, '0')).join('');

export function makeVisit({ id, place, trip, begin, demo }) {
  const { date, minutes } = cafeDay(trip.date, begin);
  if (trip.by) return makeCarVisit({ id, place, date, at: minutes, people: trip.people, demo });
  return { id, place, date, people: trip.people, expected: minutes, trainIn: trip.arrive % DAY, trainHome: trip.depart % DAY, demo };
}

const looks = (text, pattern) => typeof text === 'string' && pattern.test(text);
const whole = (n, low, high) => Number.isInteger(n) && n >= low && n <= high;

// Somebody who comes by road has no trains, so the time they get there stands in all three places. A train visit can never
// look like this: its train home leaves later than its train in. The same message, so every board understands it.
export const makeCarVisit = ({ id, place, date, at, people, demo }) => ({ id, place, date, people, expected: at, trainIn: at % DAY, trainHome: at % DAY, demo });
export const byCar = v => v.trainIn === v.trainHome && v.expected % DAY === v.trainIn;
// What "We're ready" is said to: a train's minute, or a day more for the cars of that minute, so the 15:30 train and
// somebody driving in at 15:30 never get each other's answer. visits.py READY_KEY does the same.
export const readyKey = v => (byCar(v) ? v.trainIn + DAY : v.trainIn);

// Is this really a visit, with nothing missing and nothing extra?
export function isVisit(v) {
  return !!v && Object.keys(v).sort().join() === 'date,demo,expected,id,people,place,trainHome,trainIn'
    && looks(v.id, /^[0-9a-f]{32}$/)
    && looks(v.place, /^[a-z0-9-]{1,60}$/)
    && looks(v.date, /^\d{4}-\d{2}-\d{2}$/) && realDate(v.date)
    && whole(v.people, 1, MOST_PEOPLE)
    && whole(v.expected, DAY_ENDS, DAY_ENDS + DAY - 1)
    && whole(v.trainIn, 0, DAY - 1) && whole(v.trainHome, 0, DAY - 1)
    && typeof v.demo === 'boolean'
    && betweenTrains(v);
}

// A visit happens after its train gets in and before its train home. The train in is the last one before
// the expected time, as trainArrived() counts it (00:30 belongs to that cafe night, an overnight stay's 22:40
// to the evening before), and the train home is the first one after that. "Here at 08:20" from a 21:40 train
// with a 23:20 train home is refused: the cafe could say "they came" before any train got in. visits.py agrees.
const after = (a, b) => (((a - b) % DAY) + DAY) % DAY; // minutes from clock time b to clock time a
const betweenTrains = v => v.expected - after(v.expected, v.trainIn) + after(v.trainHome, v.trainIn) >= v.expected;

function realDate(date) { // 31 February is not a date
  try { return addDays(date, 0) === date; } catch { return false; }
}

// The same visit, apart from its secret number?
export const sameVisit = (a, b) => Object.keys(a).every(key => key === 'id' || a[key] === b[key]);

// The board speaks in visit ids; the phone keeps its sent visits by place id.
export function sentEntry(sent, id) {
  return Object.entries(sent).find(([, entry]) => entry?.id === id || entry?.visit?.id === id) ?? null;
}

// ---------- on the visitor's phone ----------

// Who can be told "I'm coming"? A real place only if its owner agreed AND its board is there to
// receive it. The demo is the other way round: only the made-up place, never a real one.
export const canReceive = (place, { demo, boards }) =>
  (demo ? place.example === true : place.ownerAgreed === true && !place.example && boards.includes(place.id));

// Does the board still match your plan? `planned` is the visit as it would be sent now, or null
// if the place is not in your day any more.
export function boardSays(sent, planned) {
  if (!sent) return planned ? 'nothing' : null;
  if (!planned) return 'gone';
  return sameVisit(sent, planned) ? 'same' : 'moved';
}

// ---------- on the cafe's board ----------

// The train has to get in before a cafe can say the group is here. `minutes` is cafeNow(...).minutes.
// The board only calls this for today's visits. The train time is a clock time; the expected time is
// cafe minutes, so a train after midnight belongs to the same cafe night (00:30 on the 15:30
// train's day is 1470, not 30).
export function trainArrived(visit, minutes) {
  if (byCar(visit)) return minutes >= visit.expected - ON_TIME; // no train to wait for, and the road can be quick
  const train = visit.trainIn + DAY * Math.floor((visit.expected - visit.trainIn) / DAY);
  return minutes >= train;
}

// 'came', 'in' 25 minutes, 'now', or 12 minutes 'ago'
export function arrival(visit, minutes) {
  if (visit.came) return { state: 'came', n: 0 };
  const left = Math.ceil(visit.expected - minutes);
  if (left > 0) return { state: 'in', n: left };
  return left > -ANY_MINUTE ? { state: 'now', n: 0 } : { state: 'ago', n: -left };
}

const total = visits => visits.reduce((sum, v) => sum + v.people, 0);

// Did they come within ON_TIME minutes of the time on the board? `cameAt` is when the cafe pressed
// "They came", on the same scale as `expected`. visits.py checks the same.
export const onTime = v => v.came === true && Number.isInteger(v.cameAt) && Math.abs(v.cameAt - v.expected) <= ON_TIME;

// Everything on the board at this moment. Who comes next is always at the top.
// `expected` and `came` are people; `groups`, `arrived` and `onTime` are taps, as in claim 1.
export function boardFor(visits, { date, minutes }) {
  const today = visits.filter(v => v.date === date);
  const pile = v => (v.came ? 2 : minutes - v.expected > NOT_COMING ? 1 : 0);
  const later = [...new Set(visits.filter(v => v.date > date).map(v => v.date))].sort();
  return {
    lines: today.sort((a, b) => pile(a) - pile(b) || a.expected - b.expected || (a.key < b.key ? -1 : 1)),
    expected: total(today),
    came: total(today.filter(v => v.came)),
    groups: today.length,
    arrived: today.filter(v => v.came).length,
    onTime: today.filter(onTime).length,
    scanned: today.filter(v => v.came && v.scanned).length, // of the arrived ones: the guest's own phone scanned the live code (proof.py)
    demo: today.filter(v => v.demo).length,
    waiting: total(today.filter(v => pile(v) === 0)), // people still to come: not here yet, and not long past their time
    later: later.map(day => ({ date: day, people: total(visits.filter(v => v.date === day)) })),
  };
}

// ---------- the owner's summary: who is coming today, train by train ----------

// Minutes from a train getting in to a visitor reaching this place: out of the station, then the
// drive (with our safety margin). null if we do not know the drive, and then we never guess.
export function reachMinutes(place, drives) {
  const drive = driveMinutes(drives, place.nearestStation, place.id);
  return drive === null ? null : RULES.leaveStation + drive;
}

// Cafe minutes for a clock time: a train at 00:30 belongs to the evening before.
const cafeMinute = clock => (clock < DAY_ENDS ? clock + DAY : clock);

// The time "most" of a train's people are expected: the middle person, rounded to 5 minutes.
function middle(visits) {
  const people = visits.flatMap(v => Array(v.people).fill(v.expected)).sort((a, b) => a - b);
  return people.length ? Math.round(people[Math.floor((people.length - 1) / 2)] / 5) * 5 : null;
}

// One row for every train that gets in today, from the timetable, even if nobody has tapped yet; plus
// any train a visitor named that is not in our timetable. A train is not people: `people` only counts taps.
//   arrivals: the timetable's arrival times today, in minutes. reach: reachMinutes(...) or null.
export function trainsToday(visits, { date, minutes }, { arrivals = [], reach = null } = {}) {
  const today = visits.filter(v => v.date === date);
  const drive = today.filter(byCar), ride = today.filter(v => !byCar(v));
  const trains = [...new Set([...arrivals, ...ride.map(v => v.trainIn)].map(cafeMinute))];
  const cars = [...new Set(drive.map(v => v.expected))];
  const next = Math.min(...trains.filter(train => train >= minutes));
  return [...trains.map(train => ({ train, car: false })), ...cars.map(train => ({ train, car: true }))].sort((a, b) => a.train - b.train).map(({ train, car }) => {
    const on = car ? drive.filter(v => v.expected === train) : ride.filter(v => cafeMinute(v.trainIn) === train);
    return {
      train, // cafe minutes: 1470 is 00:30. For people who drive: the time they get here
      car,
      reachFrom: car ? train : reach === null ? null : train + reach,
      people: total(on), groups: on.length, came: total(on.filter(v => v.came)), demo: on.some(v => v.demo),
      around: middle(on),
      timetable: arrivals.some(a => cafeMinute(a) === train),
      state: !car && train === next ? 'next' : train < minutes ? 'in' : 'later',
    };
  });
}

// ---------- audience mode (join.html): "I'm coming" on the next train, in two taps ----------

// The next train in today that leaves time for this place, the first train home after it that
// works, and when the visit would begin. null if no train today fits.
export function nextTrain(place, data, { date, minutes }, people) {
  const station = place.nearestStation;
  const { arrive, home } = timetable(data.trains, station, date);
  for (const a of arrive.filter(a => a >= minutes)) {
    for (const depart of home.filter(h => h > a)) {
      const trip = { station, date, arrive: a, depart, people, backBefore: RULES.backBefore };
      const plan = timePlan(trip, [place.id], data.plan);
      if (plan.ok) return { trip, begin: plan.stops[0].begin };
    }
  }
  return null;
}

// ---------- the proof ----------

// Counts only, for a spreadsheet and evidence/visits-days.csv: how many taps still on (expected), how
// many people that is, how many people came, how many taps came (arrived), how many of those came within
// ON_TIME minutes of the board's time and of the first time sent, how many taps were cancelled, and how many of
// the taps that came were confirmed by the guest's own scan (the others only by the cafe's tap).
// A blank cell: a day closed before we kept that number. visits.py writes the same file (serve.py --counts).
const COLUMNS = ['date', 'place', 'expected', 'people', 'came', 'arrived', 'onTime', 'onTimeFirst', 'cancelled', 'scanned'];
export const COUNTS_HEADER = 'date,place,expected,people,came,arrived,on_time,on_time_first,cancelled,scanned';
export const countsFile = rows =>
  [COUNTS_HEADER, ...rows.map(r => COLUMNS.map(c => r[c] ?? '').join())].join('\n') + '\n';

// ---------- what owners say about today: open, busy or closed ----------

// An owner presses Open, Busy or Closed today on their board, and may add one short line. Visitors'
// plans for today use it. It is for one cafe day only. visits.py checks the same things.
export const STATUSES = ['open', 'busy', 'closed'];
export const NOTE_MOST = 80; // characters
// Invisible characters that could hide text or turn it round. (Arabic needs the joiners, U+200C and U+200D, so they stay.)
const HIDDEN = /[\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g;
const CONTROL = /[\u0000-\u001f\u007f-\u009f]/g;
const SPACES = /[\s\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000]+/g;

// The owner's line as plain text: no control characters, one space between words, at most NOTE_MOST
// characters (counted as Python does, so an emoji is one). null if it is not text or is too long.
export function cleanNote(text) {
  if (typeof text !== 'string' || /\p{Surrogate}/u.test(text)) return null; // half an emoji is not text
  const clean = text.replace(HIDDEN, '').replace(CONTROL, ' ').replace(SPACES, ' ').replace(/^ +| +$/g, '');
  return [...clean].length <= NOTE_MOST ? clean : null;
}

// What an owner sends: { status, note }, the note optional. { status, note } cleaned, or null.
export function ownerSay(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const keys = Object.keys(body);
  if (!keys.includes('status') || keys.some(k => k !== 'status' && k !== 'note')) return null;
  const note = cleanNote(body.note ?? '');
  if (!STATUSES.includes(body.status) || note === null || body.note === null) return null;
  return { status: body.status, note };
}

// What a phone heard, from our server or the demo's board, kept only if it is well formed and was said
// on today's cafe day. A status from yesterday is no status. `today` is cafeNow(...).date.
export function todaysSays(says, today) {
  const out = {};
  if (!says || typeof says !== 'object') return out;
  for (const [place, said] of Object.entries(says)) {
    const good = said && ownerSay({ status: said.status, note: said.note ?? '' });
    if (!good || !looks(place, /^[a-z0-9-]{1,60}$/) || !Number.isInteger(said.at) || cafeNow(said.at).date !== today) continue;
    out[place] = { ...good, at: said.at };
  }
  return out;
}

// The planner's data with every place whose owner said "Closed today" closed on `date` (today's cafe
// day). The planner already treats a closed place as unavailable, so it is never suggested, and a day
// that has it says so. The scoring rules stay as they are. Nothing closed: the same data, so the
// planner's remembered answers still count.
export function withOwnerSays(data, says, date) {
  const closed = new Set(Object.keys(says).filter(id => says[id].status === 'closed'));
  if (!closed.size) return data;
  return { ...data, places: data.places.map(p => (closed.has(p.id) ? { ...p, closedOn: date } : p)) };
}
