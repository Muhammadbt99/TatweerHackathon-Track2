// The planning engine. Every function here is pure: the same question always gets
// the same answer, and nothing touches the screen, the clock or the network.
//
// A "trip" is { date, station, arrive, depart, backBefore, people }, with times in minutes.
// "data" is    { places: [...], drives: { minutes, safetyFactor } }.

import { RULES } from './rules.js';
import { DAY, toMinutes, weekdayAt } from './time.js';

// ---------- driving ----------

// Minutes to drive from a to b, with our safety margin. null means we do not know,
// and then we never guess. Roads are used both ways, so "b|a" counts for "a|b".
export function driveMinutes(drives, a, b) {
  if (a === b) return 0;
  const raw = drives.minutes[`${a}|${b}`] ?? drives.minutes[`${b}|${a}`];
  return typeof raw === 'number' ? Math.ceil(raw * drives.safetyFactor) : null;
}

// ---------- opening hours ----------

// The opening periods that matter around a visit, as minutes since midnight of `date`.
// We also look at the evening before, because a cafe open 18:00-02:00 is still open at 01:00.
function openPeriods(place, date, start) {
  const day = Math.floor(start / DAY);
  const periods = [];
  for (let d = day - 1; d <= day + 1; d++) {
    for (const [from, to] of place.hours[weekdayAt(date, d * DAY)] ?? []) {
      let a = toMinutes(from), b = to === '24:00' ? DAY : toMinutes(to);
      if (b <= a) b += DAY;
      periods.push([a + d * DAY, b + d * DAY]);
    }
  }
  // Join periods that touch, such as 18:00-23:59 and 00:00-02:00.
  periods.sort((x, y) => x[0] - y[0]);
  return periods.reduce((out, p) => {
    const last = out.at(-1);
    if (last && p[0] <= last[1] + 1) last[1] = Math.max(last[1], p[1]);
    else out.push([...p]);
    return out;
  }, []);
}

// Some trains and places only run between two dates.
export const runsOn = (thing, date) =>
  (!thing.validFrom || date >= thing.validFrom) && (!thing.validTo || date <= thing.validTo);

// When could a visit begin if you get there at `arrive`? null if it is closed.
// `wait` is how long we would stand outside for it to open.
export function visitStart(place, date, arrive, minutes = place.minutes, wait = RULES.maxWait) {
  if (place.status === 'closed') return null;
  if (!runsOn(place, date)) return null; // the festival is only there in its season
  if (!place.hours) return arrive; // unknown hours: allowed, and labelled "check it's open"
  for (const [from, to] of openPeriods(place, date, arrive)) {
    const start = Math.max(arrive, from);
    if (start - arrive <= wait && start + minutes <= to) return start;
  }
  return null;
}

// The latest you should stay at a place you reached at stop.begin: when it closes,
// or when it gets dark for forts and dunes. Infinity if nothing says you must go.
export function latestLeave(place, date, begin) {
  if (SIGHTS.has(place.kind)) return begin - (begin % DAY) + toMinutes(RULES.daylight[1]);
  if (!place.hours) return Infinity;
  return openPeriods(place, date, begin).find(([from, to]) => from <= begin && begin < to)?.[1] ?? Infinity;
}

// A dune has no door, so there is nothing to check.
export const needsCheck = place => place.status === 'check' || (!place.hours && place.kind !== 'dunes');

// ---------- one plan ----------

export const mustBeBack = trip => trip.depart - Math.max(trip.backBefore ?? 0, RULES.backBefore);

// Works out every time for the places in this exact order.
// `from` lets the Now screen re-plan from where you are: { id, at }.
// `stay` makes every visit longer: 1.5 means half as long again.
export function timePlan(trip, order, data, from = null, stay = 1) {
  const byId = new Map(data.places.map(p => [p.id, p]));
  let here = from?.id ?? trip.station;
  let now = from?.at ?? trip.arrive + RULES.leaveStation;
  let start = now;
  const stops = [], problems = [];
  let driving = 0, idle = 0; // idle: minutes spent waiting for places to open

  for (const id of order) {
    const place = byId.get(id);
    const drive = place ? driveMinutes(data.drives, here, id) : null;
    if (drive === null) { problems.push({ type: 'unknownDrive', id }); continue; }
    let arrive = now + drive;
    const minutes = stay === 1 ? place.minutes : Math.round(place.minutes * stay / 5) * 5;
    let begin = visitStart(place, trip.date, arrive, minutes);
    if (begin === null) {
      // It opens later. Nobody should stand at a closed door for hours, so stay longer
      // where you are and set off in time for it to open.
      begin = visitStart(place, trip.date, arrive, minutes, Infinity);
      // opening after you must be back counts as closed: it is closed for as long as you are here
      if (begin === null || begin + minutes > mustBeBack(trip)) { problems.push({ type: 'closed', id }); continue; }
      const setOff = begin - drive, last = stops.at(-1);
      if (last && setOff <= latestLeave(byId.get(last.id), trip.date, last.begin)) { idle += setOff - last.leave; last.leave = setOff; arrive = begin; }
      else if (!last && !from) { idle += setOff - start; start = setOff; arrive = begin; } // still at the station, which has coffee and seats
      // otherwise you wait at the door, and "My day" says when it opens
    }
    idle += begin - arrive;
    now = begin + minutes;
    driving += drive;
    here = id;
    stops.push({ id, drive, arrive, begin, leave: now });
  }

  const driveBack = driveMinutes(data.drives, here, trip.station);
  if (driveBack === null) problems.push({ type: 'unknownDrive', id: here });
  const back = now + (driveBack ?? 0);
  const spare = mustBeBack(trip) - back;
  if (spare < 0) problems.push({ type: 'noTime', short: -spare });

  return {
    ok: problems.length === 0, problems, start, stops, back, spare, idle,
    driveBack: driveBack ?? 0,
    driving: driving + (driveBack ?? 0),
    leaveBy: mustBeBack(trip) - (driveBack ?? 0), // the last safe moment to set off
  };
}

// ---------- choosing a plan ----------

const FOOD = new Set(['cafe', 'restaurant', 'hotel', 'festival', 'souq']);
export const isFood = place => FOOD.has(place.kind);

// Forts and dunes: nobody has to open the door, so they are safe to suggest, but only in daylight.
const SIGHTS = new Set(['fort', 'dunes']);
// Both ends are measured from the midnight before the visit, so a visit that runs past midnight is never "in daylight".
const inDaylight = stop => {
  const [dawn, dusk] = RULES.daylight.map(toMinutes), midnight = stop.begin - (stop.begin % DAY);
  return stop.begin - midnight >= dawn && stop.leave - midnight <= dusk;
};
const allInDaylight = (plan, byId) => plan.stops.every(s => !SIGHTS.has(byId.get(s.id).kind) || inDaylight(s));

// Does this visit cover lunch or dinner time, so people will need to eat?
export function mealsNeeded(trip) {
  const from = trip.arrive + RULES.leaveStation, to = mustBeBack(trip);
  const meals = [];
  for (const day of [0, DAY]) {
    for (const [a, b] of RULES.meals) {
      const start = toMinutes(a) + day, end = toMinutes(b) + day;
      if (Math.min(to, end) - Math.max(from, start) >= RULES.mealOverlap) meals.push([start, end]);
    }
  }
  return meals;
}

// The numbers we compare plans by, most important first. Bigger is better.
function score(plan, trip, byId) {
  const places = plan.stops.map(s => byId.get(s.id));
  // You may stay at the last place until it is time to leave for the train, so it can cover dinner too.
  const until = (s, i) => (i === places.length - 1
    ? Math.max(s.leave, Math.min(plan.leaveBy, latestLeave(places[i], trip.date, s.begin))) : s.leave);
  const fed = mealsNeeded(trip).filter(([a, b]) =>
    plan.stops.some((s, i) => isFood(places[i]) && Math.min(until(s, i), b) - Math.max(s.begin, a) >= 15)).length;
  return [
    fed,                                          // somewhere to eat at mealtimes
    places.filter(p => p.kind === 'festival').length, // the festival, the reason most people take this train
    places.filter(p => p.localOwned).length,      // local businesses visited
    -Math.floor((plan.idle ?? 0) / 30),           // not hours of waiting for a place to open
    new Set(places.map(p => p.kind)).size,        // different kinds of place, not three cafes
    -plan.driving,                                // less driving
    plan.spare,                                   // more time to spare
  ];
}

function better(a, b) {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] > b[i];
  return false; // a tie keeps the first one found, so the answer never changes
}

// The best plan we can find, by trying every order of every choice of places.
// We only suggest places we believe are open, plus forts and dunes you can enjoy from outside.
// People can still add any other place themselves.
// Nothing near another station either: an hour in a taxi is no way to spend three.
export function suggestPlan(trip, data) {
  const byId = new Map(data.places.map(p => [p.id, p]));
  const choices = data.places
    .filter(p => (p.status === 'open' || (p.status === 'check' && SIGHTS.has(p.kind)))
      && (!p.nearestStation || p.nearestStation === trip.station)
      && driveMinutes(data.drives, trip.station, p.id) !== null)
    .map(p => p.id).sort();

  let best = null, bestScore = null;
  const tryFrom = order => {
    if (order.length) {
      const plan = comfyPlan(trip, order, data);
      if (!plan.ok) return; // adding another place cannot rescue it
      if (!allInDaylight(plan, byId)) return; // later places only make it later
      const s = score(plan, trip, byId);
      if (!best || better(s, bestScore)) [best, bestScore] = [{ ...plan, order: [...order] }, s];
    }
    if (order.length === RULES.maxPlaces) return;
    for (const id of choices) if (!order.includes(id)) tryFrom([...order, id]);
  };
  tryFrom([]);
  return best; // null: nothing fits
}

// On a long day there is no need to rush: stay longer at every place, as long as
// nothing closes, nobody misses a meal and plenty of time is left over.
export function comfyPlan(trip, order, data, from = null) {
  const byId = new Map(data.places.map(p => [p.id, p]));
  const plan = timePlan(trip, order, data, from);
  if (!plan.ok || plan.spare < RULES.longDay) return plan;
  const fed = p => score(p, trip, byId)[0];
  for (let stay = RULES.longStay; stay > 1.05; stay -= 0.1) {
    const longer = timePlan(trip, order, data, from, stay);
    if (longer.ok && longer.spare >= RULES.keepSpare && fed(longer) >= fed(plan)) return longer;
  }
  return plan;
}

// ---------- changing a plan ----------

// Where does `id` fit best in this order? If nowhere, why not?
// `replace` swaps the place at that position instead of adding one.
export function tryPlace(trip, order, id, data, replace = null) {
  const byId = new Map(data.places.map(p => [p.id, p]));
  const options = replace === null
    ? Array.from({ length: order.length + 1 }, (_, i) => [...order.slice(0, i), id, ...order.slice(i)])
    : [order.map((x, i) => (i === replace ? id : x))];
  if (replace === null && order.length >= RULES.mostPlaces) return { fits: false, reason: { type: 'full' } };

  // What the day looks like now, so a "too long" answer can say how much this change adds
  // and how much spare time it is competing with. Without both numbers, "needs 4 more min"
  // looks wrong when My day says 51 min to spare.
  const current = comfyPlan(trip, order, data);
  let best = null, bestScore = null, reason = null;
  for (const option of options) {
    const plan = timePlan(trip, option, data);
    if (plan.ok) {
      const s = score(plan, trip, byId);
      if (!best || better(s, bestScore)) [best, bestScore] = [option, s];
    } else {
      const p = plan.problems.find(x => x.id === id) ?? plan.problems.at(-1);
      const extra = plan.back - current.back;
      const together = p.type === 'noTime'
        ? { ...p, extra: extra > 0 ? extra : undefined, spare: current.spare }
        : p;
      // Keep the most helpful reason: the one that is closest to fitting.
      if (!reason || (together.type === 'noTime' && (reason.type !== 'noTime' || together.short < reason.short))) reason = together;
    }
  }
  return best ? { fits: true, order: best } : { fits: false, reason };
}

// The fewest places to drop so the rest works, keeping the same order.
export function bestSubset(trip, order, data, from = null) {
  const byId = new Map(data.places.map(p => [p.id, p]));
  let best = null, bestScore = null;
  for (let mask = 0; mask < 2 ** order.length; mask++) {
    const keep = order.filter((_, i) => mask & (1 << i));
    const plan = timePlan(trip, keep, data, from);
    if (!plan.ok) continue;
    const s = [keep.length, ...score(plan, trip, byId)];
    if (!best || better(s, bestScore)) [best, bestScore] = [{ ...plan, order: keep, dropped: order.filter(x => !keep.includes(x)) }, s];
  }
  return best; // null: you cannot even get straight back in time
}
