// What to say on the day. Pure functions again: give them the day and the time,
// and they say what to do next. Because nothing counts seconds in the background,
// a phone that slept for an hour is right again the moment it wakes up.
//
// A "day" is the plan people started:
// { trip, leaveStation, stops: [{id, arrive, begin, leave}], leaveBy, back, left, skipped }
// `left` is how many times they have told us "we've left" (0 = not yet left the station).

import { RULES, backEarly, goesBack, startOf } from './rules.js';
import { DAY, addDays, toMinutes } from './time.js';
import { bestSubset, comfyPlan, driveMinutes, inTheDark, isSight, latestLeave, mustBeBack, needsCheck, runsOn } from './planner.js';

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
  && ['station', 'date', 'arrive', 'depart', 'people', 'by', 'start'].every(k => day.trip[k] === trip[k])
  && backEarly(day.trip) === backEarly(trip)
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
  // (a day whose only place was shut is a drive away: that one goes on to 'returning' below)
  if (!day.stops.length && !day.shut) return { ...base, leg: 1, phase: 'stay', target: trip.depart }; // no time for any place
  if (leg > final) {
    const tooLate = goesBack(trip) && day.back > trip.depart - 5;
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
  const here = leg === 0 ? startOf(trip) : day.stops[leg - 1].id;
  const done = day.stops.slice(0, leg), rest = day.stops.slice(leg).map(s => s.id);
  const best = bestSubset(trip, rest, data, { id: here, at });
  if (!best) { // not even straight back in time: be honest and head for the train now
    const back = at + (goesBack(trip) ? driveMinutes(data.drives, here, startOf(trip)) ?? 0 : 0);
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

// The place you are at, or on your way to, when "It's shut" can be pressed; null on the way back or before the first one.
export function shutPlace(day, now) {
  const s = statusAt(day, now);
  return ['plenty', 'ready', 'leave'].includes(s.phase) ? s.from : null;
}

const EAT = ['cafe', 'restaurant'];

// "It's shut": that place goes, and the day is planned again from its door, at this minute.
// First choice: a place that costs none of the later stops, of the same kind, with known hours, and near.
// { day, instead: the place to go to now (null: nothing fits, go on with the day or to the train), drive, dropped }
// `avoid`: ids never to offer. Null when there is no such place.
export function itsShut(day, now, data, avoid = []) {
  const id = shutPlace(day, now);
  if (id === null) return null;
  const { trip } = day, i = currentLeg(day, now) - 1, at = Math.max(Math.floor(now), trip.arrive), start = { id, at };
  const done = day.stops.slice(0, i), rest = day.stops.slice(i + 1).map(s => s.id), byId = new Map(data.places.map(p => [p.id, p]));
  const shut = [...(day.shut ?? []), id], used = new Set([...shut, ...avoid, ...day.stops.map(s => s.id), ...day.skipped]);
  const food = p => EAT.includes(p.kind);
  const later = bestSubset(trip, rest, data, start); // null: not even straight back in time
  const plans = data.places
    .filter(p => later && !used.has(p.id) && p.status !== 'closed' && p.kind !== 'festival')
    .map(p => {
      const drive = driveMinutes(data.drives, id, p.id);
      if (drive === null) return null;
      // as many of the later places as still fit after it, and it comes first
      for (let keep = later.order; ; keep = keep.slice(0, -1)) {
        const plan = comfyPlan(trip, [p.id, ...keep], data, start);
        if (plan.ok && plan.stops[0].begin - plan.stops[0].arrive <= RULES.maxWait && !inTheDark(plan, byId, trip.date).includes(p.id)) return { p, plan, keep, drive };
        if (!keep.length) return null;
      }
    }).filter(Boolean)
    .sort((a, b) => b.keep.length - a.keep.length || (food(b.p) === food(byId.get(id))) - (food(a.p) === food(byId.get(id)))
      || needsCheck(a.p) - needsCheck(b.p) || a.drive - b.drive);
  const best = plans[0];
  const from = { ...day, stops: day.stops.slice(0, i + 1), shut };
  if (!best) { // on with the rest of the day, or straight to the train
    const next = replanAfter({ ...from, stops: day.stops }, i + 1, at, data);
    return { day: withLastCall({ ...next, stops: next.stops.filter(s => s.id !== id), left: i + 1 }, data), shut: id, instead: null, drive: null, dropped: next.skipped.slice(day.skipped.length) };
  }
  const dropped = rest.filter(x => !best.keep.includes(x));
  return { shut: id, instead: best.p.id, drive: best.drive, dropped,
    day: withLastCall({ ...from, stops: [...done, ...best.plan.stops.map(toPlace)], leaveBy: best.plan.leaveBy, back: best.plan.back, left: i + 1, skipped: [...day.skipped, ...dropped] }, data) };
}

// The next train home we know about after `now`, if our timetable covers that date.
export function nextTrain(trains, station, date, now) {
  return trains
    .filter(t => t.fromStation === station)
    .flatMap(t => [0, 1].map(d => ({ ...t, at: toMinutes(t.departs) + d * DAY, date: addDays(date, d) })))
    .filter(t => t.at > now && runsOn(t, t.date))
    .sort((a, b) => a.at - b.at)[0] ?? null;
}
