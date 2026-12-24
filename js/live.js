// What to say on the day. Pure functions again: give them the day and the time,
// and they say what to do next. Because nothing counts seconds in the background,
// a phone that slept for an hour is right again the moment it wakes up.
//
// A "day" is the plan people started:
// { trip, leaveStation, stops: [{id, arrive, begin, leave}], leaveBy, back, left, skipped }
// `left` is how many times they have told us "we've left" (0 = not yet left the station).

import { RULES } from './rules.js';
import { DAY, addDays, toMinutes } from './time.js';
import { bestSubset, comfyPlan, driveMinutes, isSight, latestLeave, mustBeBack, runsOn } from './planner.js';

const toPlace = p => ({ id: p.id, arrive: p.arrive, begin: p.begin, leave: p.leave });

// The latest you should stay at the last place: time for the train, or earlier if it closes
// or gets dark there. Without this, "Now" would keep you on a dune long after sunset.
function withLastCall(day, data) {
  const last = day.stops.at(-1), place = last && data.places.find(p => p.id === last.id);
  const until = place ? latestLeave(place, day.trip.date, last.begin) : Infinity;
  return { ...day, lastCall: Math.max(last?.leave ?? 0, Math.min(day.leaveBy, until)) };
}

export function startDay(trip, order, data) {
  const plan = comfyPlan(trip, order, data);
  return withLastCall({
    trip, leaveStation: plan.start, stops: plan.stops.map(toPlace),
    leaveBy: plan.leaveBy, back: plan.back, left: 0, skipped: [],
  }, data);
}

// Why you go before the train needs you to: 'dark' at a dune or a fort, 'closes' anywhere else, or null.
export function lastCallWhy(day, data) {
  const last = day.stops.at(-1), place = last && data.places.find(p => p.id === last.id);
  return !place || (day.lastCall ?? day.leaveBy) >= day.leaveBy ? null : isSight(place) ? 'dark' : 'closes';
}

// Is the started day still this trip, with these same places? "Running late" can only have moved times and
// dropped places, so everything in the order is either still a stop or was skipped.
export const isDayOf = (day, trip, order) => !!day && !!trip
  && ['station', 'date', 'arrive', 'depart', 'people'].every(k => day.trip[k] === trip[k])
  && Math.max(day.trip.backBefore ?? 0, RULES.backBefore) === Math.max(trip.backBefore ?? 0, RULES.backBefore)
  && [...day.stops.map(s => s.id), ...(day.skipped ?? [])].sort().join() === [...order].sort().join();

// Leg 0 leaves the station, leg 1 leaves the first place, ... the last leg goes back to the train.
const lastLeg = day => day.stops.length;
const leaveTime = (day, leg) =>
  leg === lastLeg(day) ? Math.min(day.leaveBy, day.lastCall ?? day.leaveBy) : leg === 0 ? day.leaveStation : day.stops[leg - 1].leave;

// Which leg are we on? People forget to press the button, so once they should have reached
// the next place we move on for them. But never for the last leg: the train is too important.
function currentLeg(day, now) {
  let leg = Math.min(day.left, lastLeg(day) + 1);
  while (leg < lastLeg(day) && now >= day.stops[leg].arrive) leg++;
  return leg;
}

// phase: before | plenty | ready | leave | miss | returning | stay | gone
// target: the moment the big countdown counts to
export function statusAt(day, now) {
  const { trip } = day, leg = currentLeg(day, now), final = lastLeg(day);
  const base = { leg, leaveBy: day.leaveBy, trainAt: trip.depart };

  if (now >= trip.depart) return { ...base, phase: 'gone', target: trip.depart };
  if (leg === 0 && now < trip.arrive) return { ...base, phase: 'before', target: trip.arrive };
  if (!day.stops.length) return { ...base, leg: 1, phase: 'stay', target: trip.depart }; // no time for any place
  if (leg > final) {
    const tooLate = day.back > trip.depart - 5;
    return { ...base, phase: tooLate ? 'miss' : 'returning', target: trip.depart };
  }

  const target = leaveTime(day, leg), left = target - now;
  const from = leg === 0 ? null : day.stops[leg - 1];
  const to = leg === final ? null : day.stops[leg].id; // null means "the train"
  const riding = !!from && now < from.arrive;
  let phase = left > RULES.getReady ? 'plenty' : left > 0 ? 'ready' : 'leave';
  if (leg === final && now - day.leaveBy >= RULES.mayMiss) phase = 'miss'; // the train, not the place, decides this
  return { ...base, phase, target, riding, from: from?.id ?? null, to };
}

// Re-time everything after `leg`, starting from its place at minute `at`. Drops places that no longer fit.
function replanAfter(day, leg, at, data) {
  const { trip } = day;
  const here = leg === 0 ? trip.station : day.stops[leg - 1].id;
  const done = day.stops.slice(0, leg), rest = day.stops.slice(leg).map(s => s.id);
  const best = bestSubset(trip, rest, data, { id: here, at });
  if (!best) { // not even straight back in time: be honest and head for the train now
    const back = at + (driveMinutes(data.drives, here, trip.station) ?? 0);
    const leaveBy = mustBeBack(trip) - (back - at);
    return withLastCall({ ...day, stops: done, leaveBy, back, skipped: [...day.skipped, ...rest] }, data);
  }
  const plan = comfyPlan(trip, best.order, data, { id: here, at });
  const next = { ...day, stops: [...done, ...plan.stops.map(toPlace)], leaveBy: plan.leaveBy, back: plan.back,
    skipped: [...day.skipped, ...best.dropped] };
  if (leg === 0) next.leaveStation = at;
  return withLastCall(next, data);
}

// "We've left": re-time the rest from this minute.
export function markLeft(day, now, data) {
  const leg = currentLeg(day, now);
  if (leg > lastLeg(day)) return day;
  const at = Math.max(Math.floor(now), day.trip.arrive);
  const next = replanAfter(day, leg, at, data);
  return { ...next, left: leg + 1 };
}

// "I'm running late": everything moves 15 minutes, and places are dropped if they no longer fit.
// The time to leave for the train never moves, because the train does not wait.
export function runLate(day, now, data, extra = RULES.late) {
  const leg = currentLeg(day, now);
  if (leg >= lastLeg(day)) return { day, moved: false, dropped: [] };

  const at = Math.max(leaveTime(day, leg), Math.floor(now)) + extra;
  let base = { ...day, left: leg };
  if (leg > 0) {
    const s = day.stops[leg - 1], riding = now < s.arrive;
    const shifted = riding ? { ...s, arrive: s.arrive + extra, begin: s.begin + extra, leave: at } : { ...s, leave: at };
    base = { ...base, stops: day.stops.map((x, i) => (i === leg - 1 ? shifted : x)) };
  }
  const next = replanAfter(base, leg, at, data);
  if (leg > 0 && next.stops.length === leg) { // this is now the last place before the train
    next.stops[leg - 1] = { ...next.stops[leg - 1], leave: Math.min(at, next.leaveBy) };
    Object.assign(next, withLastCall(next, data));
  }
  return { day: next, moved: true, dropped: next.skipped.slice(day.skipped.length) };
}

// The next train home we know about after `now`, if our timetable covers that date.
export function nextTrain(trains, station, date, now) {
  return trains
    .filter(t => t.fromStation === station)
    .flatMap(t => [0, 1].map(d => ({ ...t, at: toMinutes(t.departs) + d * DAY, date: addDays(date, d) })))
    .filter(t => t.at > now && runsOn(t, t.date))
    .sort((a, b) => a.at - b.at)[0] ?? null;
}
