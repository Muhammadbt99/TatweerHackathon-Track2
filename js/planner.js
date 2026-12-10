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
export function visitStart(place, date, arrive, minutes = place.minutes) {
  if (place.status === 'closed') return null;
  if (!runsOn(place, date)) return null; // the festival is only there in its season
  if (!place.hours) return arrive; // unknown hours: allowed, and labelled "check it's open"
  for (const [from, to] of openPeriods(place, date, arrive)) {
    const start = Math.max(arrive, from);
    if (start - arrive <= RULES.maxWait && start + minutes <= to) return start;
  }
  return null;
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
  const start = now, stops = [], problems = [];
  let driving = 0;

  for (const id of order) {
    const place = byId.get(id);
    const drive = place ? driveMinutes(data.drives, here, id) : null;
    if (drive === null) { problems.push({ type: 'unknownDrive', id }); continue; }
    const arrive = now + drive;
    const minutes = stay === 1 ? place.minutes : Math.round(place.minutes * stay / 5) * 5;
    const begin = visitStart(place, trip.date, arrive, minutes);
    if (begin === null) { problems.push({ type: 'closed', id }); continue; }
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
    ok: problems.length === 0, problems, start, stops, back, spare,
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
const inDaylight = stop => {
  const [dawn, dusk] = RULES.daylight.map(toMinutes);
  return stop.begin % DAY >= dawn && stop.leave % DAY <= dusk;
};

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
  const fed = mealsNeeded(trip).filter(([a, b]) =>
    plan.stops.some((s, i) => isFood(places[i]) && Math.min(s.leave, b) - Math.max(s.begin, a) >= 15)).length;
  return [
    fed,                                          // somewhere to eat at mealtimes
    places.filter(p => p.localOwned).length,      // local businesses visited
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
      const last = plan.stops.at(-1);
      if (SIGHTS.has(byId.get(last.id).kind) && !inDaylight(last)) return;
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

  let best = null, bestScore = null, reason = null;
  for (const option of options) {
    const plan = timePlan(trip, option, data);
    if (plan.ok) {
      const s = score(plan, trip, byId);
      if (!best || better(s, bestScore)) [best, bestScore] = [option, s];
    } else {
      const p = plan.problems.find(x => x.id === id) ?? plan.problems.at(-1);
      // Keep the most helpful reason: the one that is closest to fitting.
      if (!reason || (p.type === 'noTime' && (reason.type !== 'noTime' || p.short < reason.short))) reason = p;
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
