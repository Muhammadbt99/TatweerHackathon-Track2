// The Visitor Board's rules: what a visitor sends to a cafe, and how the cafe's board sorts it.
// Pure functions again, like the planner. visits.py checks the same things on the server.
//
// A "visit" is all that is ever sent: no name, no phone number, no location.
// { id, place, date, people, expected, trainIn, trainHome, demo }, with times in minutes.

import { DAY, addDays, dubaiDate, dubaiMinutes } from './time.js';

const DAY_ENDS = 4 * 60;     // a cafe's day ends at 4 in the morning, so 00:30 is still "tonight"
const ANY_MINUTE = 10;       // this many minutes after the expected time we still say "any minute"
export const NOT_COMING = 60; // after this many, the line moves down, and can be cleared from the board
const MOST_PEOPLE = 12;      // the same as on the My train screen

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
  return { id, place, date, people: trip.people, expected: minutes, trainIn: trip.arrive % DAY, trainHome: trip.depart % DAY, demo };
}

const looks = (text, pattern) => typeof text === 'string' && pattern.test(text);
const whole = (n, low, high) => Number.isInteger(n) && n >= low && n <= high;

// Is this really a visit, with nothing missing and nothing extra?
export function isVisit(v) {
  return !!v && Object.keys(v).sort().join() === 'date,demo,expected,id,people,place,trainHome,trainIn'
    && looks(v.id, /^[0-9a-f]{32}$/)
    && looks(v.place, /^[a-z0-9-]{1,60}$/)
    && looks(v.date, /^\d{4}-\d{2}-\d{2}$/) && realDate(v.date)
    && whole(v.people, 1, MOST_PEOPLE)
    && whole(v.expected, DAY_ENDS, DAY_ENDS + DAY - 1)
    && whole(v.trainIn, 0, DAY - 1) && whole(v.trainHome, 0, DAY - 1)
    && typeof v.demo === 'boolean';
}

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

// Everything on the board at this moment. Who comes next is always at the top.
export function boardFor(visits, { date, minutes }) {
  const today = visits.filter(v => v.date === date);
  const pile = v => (v.came ? 2 : minutes - v.expected > NOT_COMING ? 1 : 0);
  const later = [...new Set(visits.filter(v => v.date > date).map(v => v.date))].sort();
  return {
    lines: today.sort((a, b) => pile(a) - pile(b) || a.expected - b.expected || (a.key < b.key ? -1 : 1)),
    expected: total(today),
    came: total(today.filter(v => v.came)),
    later: later.map(day => ({ date: day, people: total(visits.filter(v => v.date === day)) })),
  };
}

// ---------- the proof ----------

// Counts only, for a spreadsheet: how many taps, how many people that is, and how many really came.
export const countsFile = rows =>
  ['date,place,expected,people,came', ...rows.map(r => [r.date, r.place, r.expected, r.people, r.came].join())].join('\n') + '\n';
