// What to say on the day. Pure functions again: give them the day and the time,
// and they say what to do next. Because nothing counts seconds in the background,
// a phone that slept for an hour is right again the moment it wakes up.
//
// A "day" is the plan people started:
// { trip, leaveStation, stops: [{id, arrive, begin, leave}], leaveBy, back, left, skipped }
// `left` is how many times they have told us "we've left" (0 = not yet left the station).

import { RULES } from './rules.js';
import { bestSubset, driveMinutes, mustBeBack, timePlan } from './planner.js';

const toPlace = p => ({ id: p.id, arrive: p.arrive, begin: p.begin, leave: p.leave });

export function startDay(trip, order, data) {
  const plan = timePlan(trip, order, data);
  return {
    trip, leaveStation: plan.start, stops: plan.stops.map(toPlace),
    leaveBy: plan.leaveBy, back: plan.back, left: 0, skipped: [],
  };
}

// Leg 0 leaves the station, leg 1 leaves the first place, ... the last leg goes back to the train.
const lastLeg = day => day.stops.length;
const leaveTime = (day, leg) =>
  leg === lastLeg(day) ? day.leaveBy : leg === 0 ? day.leaveStation : day.stops[leg - 1].leave;

// Which leg are we on? People forget to press the button, so once they should have reached
// the next place we move on for them. But never for the last leg: the train is too important.
function currentLeg(day, now) {
  let leg = Math.min(day.left, lastLeg(day) + 1);
  while (leg < lastLeg(day) && now >= day.stops[leg].arrive) leg++;
  return leg;
}

// phase: before | plenty | ready | leave | miss | returning | gone
// target: the moment the big countdown counts to
export function statusAt(day, now) {
  const { trip } = day, leg = currentLeg(day, now), final = lastLeg(day);
  const base = { leg, leaveBy: day.leaveBy, trainAt: trip.depart };

  if (now >= trip.depart) return { ...base, phase: 'gone', target: trip.depart };
  if (leg > final) {
    const tooLate = day.back > trip.depart - 5;
    return { ...base, phase: tooLate ? 'miss' : 'returning', target: trip.depart };
  }
  if (leg === 0 && now < trip.arrive) return { ...base, phase: 'before', target: trip.arrive };

  const target = leaveTime(day, leg), left = target - now;
  const from = leg === 0 ? null : day.stops[leg - 1];
  const to = leg === final ? null : day.stops[leg].id; // null means "the train"
  const riding = !!from && now < from.arrive;
  let phase = left > RULES.getReady ? 'plenty' : left > 0 ? 'ready' : 'leave';
  if (leg === final && left <= -RULES.mayMiss) phase = 'miss';
  return { ...base, phase, target, riding, from: from?.id ?? null, to };
}

// Re-time everything after `leg`, starting from its place at minute `at`. Drops places that no longer fit.
function replanAfter(day, leg, at, data) {
  const { trip } = day;
  const here = leg === 0 ? trip.station : day.stops[leg - 1].id;
  const done = day.stops.slice(0, leg), rest = day.stops.slice(leg).map(s => s.id);
  const plan = bestSubset(trip, rest, data, { id: here, at });
  if (!plan) { // not even straight back in time: be honest and head for the train now
    const back = at + (driveMinutes(data.drives, here, trip.station) ?? 0);
    const leaveBy = mustBeBack(trip) - (back - at);
    return { ...day, stops: done, leaveBy, back, skipped: [...day.skipped, ...rest] };
  }
  const next = { ...day, stops: [...done, ...plan.stops.map(toPlace)], leaveBy: plan.leaveBy, back: plan.back,
    skipped: [...day.skipped, ...plan.dropped] };
  if (leg === 0) next.leaveStation = at;
  return next;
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
  if (leg >= lastLeg(day) && day.stops.length) return { day, moved: false, dropped: [] };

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
  }
  return { day: next, moved: true, dropped: next.skipped.slice(day.skipped.length) };
}

// The next train home we know about after `now`, if our timetable covers that date.
export function nextTrain(trains, station, date, now) {
  return trains
    .filter(t => t.fromStation === station && coversDate(t, date))
    .map(t => ({ ...t, at: Number(t.departs.slice(0, 2)) * 60 + Number(t.departs.slice(3)) }))
    .flatMap(t => [t, { ...t, at: t.at + 1440 }])
    .filter(t => t.at > now)
    .sort((a, b) => a.at - b.at)[0] ?? null;
}

// Does this train run on this date, as far as our copy of the timetable says?
export const coversDate = (train, date) =>
  (!train.validFrom || date >= train.validFrom) && (!train.validTo || date <= train.validTo);
