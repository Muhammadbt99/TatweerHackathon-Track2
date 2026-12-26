// The planning engine. Every function here is pure: the same question always gets
// the same answer, and nothing touches the screen, the clock or the network.
//
// A "trip" is { date, station, arrive, depart, backBefore, people }, with times in minutes.
// "data" is    { places: [...], drives: { minutes, safetyFactor } }.

import { RULES, backEarly, byRoad, daylightOn, goesBack, offIn, startOf } from './rules.js';
import { DAY, addDays, clockText, toMinutes, weekdayAt } from './time.js';

// The planner tries thousands of orders, so it remembers small answers instead of working them out again.
const remember = fn => {
  const seen = new Map();
  return key => {
    let value = seen.get(key);
    if (value === undefined) seen.set(key, value = fn(key));
    return value;
  };
};
const minutesOf = remember(toMinutes);
// The days around a date, from the day before: weekdays and dates.
const AROUND = [-1, 0, 1, 2, 3];
const weekdaysAround = remember(date => AROUND.map(d => weekdayAt(date, d * DAY)));
const datesAround = remember(date => AROUND.map(d => addDays(date, d)));
const weekday = (date, d) => weekdaysAround(date)[d + 1] ?? weekdayAt(date, d * DAY);

// The date a minute falls on: minute 1500 is already the next day.
const dateAt = (date, minutes) => {
  const d = Math.floor(minutes / DAY);
  return datesAround(date)[d + 1] ?? addDays(date, d);
};
// Every place by its id, worked out once for each list of places.
const byIds = new WeakMap();
const placesById = places => {
  if (!byIds.has(places)) byIds.set(places, new Map(places.map(p => [p.id, p])));
  return byIds.get(places);
};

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
export function openPeriods(place, date, start) {
  const day = Math.floor(start / DAY);
  const periods = [];
  for (let d = day - 1; d <= day + 1; d++) {
    for (const [from, to] of place.hours[weekday(date, d)] ?? []) {
      let a = minutesOf(from), b = to === '24:00' ? DAY : minutesOf(to);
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

// Some trains and places only run between two dates, and some trains only on some weekdays
// (`weekdays: ['mon']`: on festival Mondays the morning train leaves at 07:35, not 08:00).
export const runsOn = (thing, date) =>
  (!thing.validFrom || date >= thing.validFrom) && (!thing.validTo || date <= thing.validTo)
  && (!thing.weekdays || thing.weekdays.includes(weekdayAt(date)));

// When could a visit begin if you get there at `arrive`? null if it is closed.
// `wait` is how long we would stand outside for it to open.
export function visitStart(place, date, arrive, minutes = place.minutes, wait = RULES.maxWait) {
  if (place.status === 'closed') return null;
  if (place.closedOn === date) return null; // its owner said "Closed today" on its board (js/owner-news.js)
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
  if (SIGHTS.has(place.kind)) return begin - (begin % DAY) + minutesOf(place.dusk ?? daylightOn(dateAt(date, begin))[1]); // `dusk`: they stay for the sunset (js/sunset.js)
  if (!place.hours) return Infinity;
  return openPeriods(place, date, begin).find(([from, to]) => from <= begin && begin < to)?.[1] ?? Infinity;
}

// A dune has no door, so there is nothing to check.
export const needsCheck = place => place.status === 'check' || (!place.hours && place.kind !== 'dunes');

// The next place opens `wait` minutes after we could be there. Share those minutes between the places before it, the
// longer visits getting more, so nobody sits four hours in one cafe. null if a place would then be closed or dark.
function shareWait(stops, wait, date, byId) {
  const whole = stops.reduce((sum, s) => sum + s.leave - s.begin, 0);
  let moved = 0, left = wait;
  const out = [];
  for (const [i, s] of stops.entries()) {
    const more = i === stops.length - 1 ? left : Math.round(wait * (s.leave - s.begin) / whole / 5) * 5;
    const begin = s.begin + moved, leave = s.leave + moved + more, place = byId.get(s.id);
    if (more < 0 || visitStart(place, date, begin, leave - begin, 0) !== begin || leave > latestLeave(place, date, begin)) return null;
    out.push({ ...s, arrive: s.arrive + moved, begin, leave });
    moved += more;
    left -= more;
  }
  return out;
}

// ---------- one plan ----------

export const mustBeBack = trip => trip.depart - backEarly(trip);

// Works out every time for the places in this exact order.
// `from` lets the Now screen re-plan from where you are: { id, at }.
// `stay` makes every visit longer: 1.5 means half as long again.
// Off a bus the ride back is a taxi that still has to come, so a suggested trip to the festival keeps some minutes for it.
const taxiInTime = (trip, plan) => !goesBack(trip) || plan.spare >= RULES.taxiWait;

// A day that does not fit gets a shorter time at the festival, a quarter of an hour at a time, before anything
// is dropped: `cut` is the minutes taken off. By train, only when the full stay would have fitted on its own.
export function timePlan(trip, order, data, from = null, stay = 1) {
  const plan = timeOrder(trip, order, data, from, stay);
  if (plan.ok || stay !== 1) return plan;
  const byId = placesById(data.places), festival = order.map(id => byId.get(id)).find(p => p?.kind === 'festival');
  if (festival && !byRoad(trip) && !timeOrder(trip, [festival.id], data, null, 1).ok) return plan;
  let fits = plan;
  for (let cut = 15; festival && festival.minutes - cut >= RULES.shortFestival; cut += 15) {
    const shorter = timeOrder(trip, order, data, from, 1, cut);
    if (shorter.ok) fits = { ...shorter, cut };
    if (shorter.ok && taxiInTime(trip, shorter)) break;
  }
  return fits;
}

function timeOrder(trip, order, data, from, stay, cut = 0) {
  const byId = placesById(data.places);
  let here = from?.id ?? startOf(trip);
  let now = from?.at ?? trip.arrive + offIn(trip);
  let start = now;
  const stops = [], problems = [];
  let driving = 0, idle = 0; // idle: minutes spent waiting for places to open

  for (const id of order) {
    const place = byId.get(id);
    const drive = place ? driveMinutes(data.drives, here, id) : null;
    if (drive === null) { problems.push({ type: 'unknownDrive', id }); continue; }
    let arrive = now + drive;
    const minutes = stay === 1 ? place.minutes - (place.kind === 'festival' ? cut : 0) : Math.round(place.minutes * stay / 5) * 5;
    let begin = visitStart(place, trip.date, arrive, minutes);
    if (begin === null) {
      // It opens later. Nobody should stand at a closed door for hours, so stay longer
      // where you are and set off in time for it to open.
      begin = visitStart(place, trip.date, arrive, minutes, Infinity);
      // opening after you must be back counts as closed: it is closed for as long as you are here
      if (begin === null || begin + minutes > mustBeBack(trip)) { problems.push({ type: 'closed', id }); continue; }
      const setOff = begin - drive, last = stops.at(-1);
      if (last && setOff <= latestLeave(byId.get(last.id), trip.date, last.begin)) {
        const wait = setOff - last.leave;
        idle += wait;
        const shared = from ? null : shareWait(stops, wait, trip.date, byId); // once the day has started, what is behind you stays
        if (shared) stops.splice(0, stops.length, ...shared); else last.leave = setOff;
        arrive = begin;
      }
      else if (!last && !from) { idle += setOff - start; start = setOff; arrive = begin; } // still at the station, which has coffee and seats
      // otherwise you wait at the door, and "My day" says when it opens
    }
    idle += begin - arrive;
    now = begin + minutes;
    driving += drive;
    here = id;
    stops.push({ id, drive, arrive, begin, leave: now });
  }

  const driveBack = goesBack(trip) ? driveMinutes(data.drives, here, startOf(trip)) : 0;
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
export const isSight = place => SIGHTS.has(place.kind);
// Somebody's own cafe, shop or farm: not a sight, the festival or a hotel.
export const isLocalStop = place => !isSight(place) && !['festival', 'hotel'].includes(place.kind);
const isLocalOwned = place => place.localOwned === true && !place.example;
// Both ends are measured from the midnight before the visit, so a visit that runs past midnight is never "in daylight".
const inDaylight = (stop, date, place) => {
  const [dawn, light] = daylightOn(dateAt(date, stop.begin)).map(x => minutesOf(x)), dusk = place.dusk ? minutesOf(place.dusk) : light, midnight = stop.begin - (stop.begin % DAY);
  return stop.begin - midnight >= dawn && stop.leave - midnight <= dusk;
};
const allInDaylight = (plan, byId, date) => inTheDark(plan, byId, date).length === 0;
// The forts and dunes this plan reaches outside daylight.
export const inTheDark = (plan, byId, date) => plan.stops.filter(s => SIGHTS.has(byId.get(s.id).kind) && !inDaylight(s, date, byId.get(s.id))).map(s => s.id);

// Does this visit cover lunch or dinner time, so people will need to eat?
export function mealsNeeded(trip) {
  const from = trip.arrive + offIn(trip), to = mustBeBack(trip);
  const meals = [];
  for (const day of [0, DAY]) {
    for (const [a, b] of RULES.meals) {
      const start = minutesOf(a) + day, end = minutesOf(b) + day;
      if (Math.min(to, end) - Math.max(from, start) >= RULES.mealOverlap) meals.push([start, end]);
    }
  }
  return meals;
}

// Which mealtimes this plan feeds, and where: [{ meal: [start, end], id }].
function mealsFed(plan, trip, byId) {
  const places = plan.stops.map(s => byId.get(s.id));
  // You may stay at the last place until it is time to leave for the train, so it can cover dinner too.
  const until = (s, i) => (i === places.length - 1
    ? Math.max(s.leave, Math.min(plan.leaveBy, latestLeave(places[i], trip.date, s.begin))) : s.leave);
  return mealsNeeded(trip).flatMap(([a, b]) => {
    const at = plan.stops.find((s, i) => isFood(places[i]) && Math.min(until(s, i), b) - Math.max(s.begin, a) >= 15);
    return at ? [{ meal: [a, b], id: at.id }] : [];
  });
}

// 'lunch' or 'dinner'
const mealName = ([start]) => (start % DAY < minutesOf(RULES.meals[1][0]) ? 'lunch' : 'dinner');

// The numbers we compare plans by, most important first. Bigger is better.
function score(plan, trip, byId) {
  const places = plan.stops.map(s => byId.get(s.id));
  return [
    mealsFed(plan, trip, byId).length,           // somewhere to eat at mealtimes
    places.filter(p => p.kind === 'festival').length, // the festival, the reason most people take this train
    // somebody's own cafe, shop or farm. Which one is not a reason (see takeTurns), but the demo needs its made-up cafe
    Number(places.some(isLocalStop)) + Number(places.some(p => p.example)),
    places.filter(isLocalOwned).length,             // prefer plans with more locally-owned businesses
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
export const suggestPlan = (trip, data) => choosePlans(trip, data).plan; // null: nothing fits

// A car with most of a day drives on from Madinat Zayed to Liwa and the festival: no station holds it (null).
const reach = trip => (trip.station === 'madinat-zayed' && byRoad(trip) && !goesBack(trip) && trip.depart - trip.arrive >= RULES.farDay ? null : trip.station);

// The places we may suggest from this station (the gap map counts the same ones as open).
export const suggestable = (place, station, drives, start = station) =>
  (place.status === 'open' || (place.status === 'check' && SIGHTS.has(place.kind)))
  && (!station || !place.nearestStation || place.nearestStation === station)
  && driveMinutes(drives, start, place.id) !== null;

// The same search, and the busier day we did not pick, if any: { plan, other }.
// Found in testing: a long day drove out to Tal Moreeb, back to town for lunch and out again, 97 more
// minutes in a taxi, just to wait less and eat at lunchtime. Meals and less waiting still come first,
// but not at any price. When they cost more than RULES.extraDrive minutes of driving, we suggest the
// day with less driving, and keep the busier one as `other`, so "My day" can offer the choice.
// The day with less driving may stay longer in one place, but never waits at a closed door.
export function choosePlans(trip, data) {
  // The search takes a moment, and the same trip is asked about from several places, so we keep a few
  // answers for each set of data. Our data never changes while the app runs.
  const key = JSON.stringify([trip.station, trip.date, trip.arrive, trip.depart, trip.backBefore, trip.by, trip.start]);
  const seen = searches.get(data) ?? new Map();
  searches.set(data, seen);
  if (!seen.has(key)) {
    if (seen.size > 40) seen.clear();
    const first = search(trip, data), found = first.plan ? { ...first, plan: takeTurns(trip, first.plan, data) } : first;
    const plan = byRoad(trip) && found.plan ? fillDay(trip, found.plan, data) : found.plan;
    seen.set(key, plan === found.plan ? found : { plan, other: null }); // a full day needs no busier one beside it
  }
  return seen.get(key);
}
const searches = new WeakMap();

// The day with one more place put anywhere in it, and then with any one of the others moved too.
function withOneMore(order, id) {
  const put = (list, x, i) => [...list.slice(0, i), x, ...list.slice(i)], seen = new Map();
  for (let i = 0; i <= order.length; i++) {
    const more = put(order, id, i);
    for (const x of more) {
      const rest = more.filter(y => y !== x);
      for (let j = 0; j <= rest.length; j++) { const o = put(rest, x, j); seen.set(o.join(), o); }
    }
  }
  return seen.values();
}

// Someone who drives in at eight had two hours at a dates shop and three in a cafe, until the festival opened at four.
// So a long wait gets another place on the way: never less festival, a missed meal or much more driving for it.
function fillDay(trip, plan, data) {
  const byId = placesById(data.places), at = s => byId.get(s.id);
  const tooLong = p => p.stops.reduce((sum, s) => sum + (['festival', 'dunes'].includes(at(s).kind) ? 0
    : Math.max(0, s.leave - s.begin - Math.max(RULES.longStop, at(s).minutes * 2))), 0);
  const festival = p => p.stops.reduce((sum, s) => sum + (at(s).kind === 'festival' ? s.leave - s.begin : 0), 0);
  let day = plan;
  while (tooLong(day) > 0 && day.order.length < RULES.mostPlaces) {
    let best = null;
    for (const p of data.places) {
      if (day.order.includes(p.id) || !suggestable(p, reach(trip), data.drives, startOf(trip))) continue;
      for (const order of withOneMore(day.order, p.id)) {
        const next = comfyPlan(trip, order, data);
        if (!next.ok || !allInDaylight(next, byId, trip.date) || next.stops.some(s => s.begin - s.arrive > RULES.maxWait)
          || festival(next) < festival(day) || next.driving - day.driving > RULES.fillDrive
          || mealsFed(next, trip, byId).length < mealsFed(day, trip, byId).length) continue;
        const s = [-tooLong(next), -next.driving];
        if (s[0] > -tooLong(day) && (!best || better(s, best.score))) best = { plan: { ...next, order }, score: s };
      }
    }
    if (!best) break;
    day = best.plan;
  }
  return day;
}

// One cafe is always a few minutes nearer, and one shop was in every plan. So places that suit the day just as well take turns:
// the same meals, as many kinds of place, the same time at the festival, no waiting at a door and at most
// RULES.shareDrive minutes more driving. The date and the arrival decide whose turn it is, so the same trip
// always gets the same answer. The made-up cafe of the demo takes no turns: its story is always the same.
function takeTurns(trip, plan, data) {
  const byId = placesById(data.places);
  if (plan.cut || plan.order.some(id => byId.get(id).example)) return plan;
  const festival = p => p.stops.reduce((sum, s) => sum + (byId.get(s.id).kind === 'festival' ? s.leave - s.begin : 0), 0);
  const fed = p => mealsFed(p, trip, byId).length, kinds = p => new Set(p.stops.map(s => byId.get(s.id).kind)).size;
  const asGood = p => p.ok && !p.cut && allInDaylight(p, byId, trip.date) && p.stops.every(s => s.begin - s.arrive <= RULES.maxWait)
    && fed(p) >= fed(plan) && kinds(p) >= kinds(plan) && festival(p) >= festival(plan) && p.driving - plan.driving <= RULES.shareDrive;
  const road = order => [...order, trip.station ?? order.at(-1)].reduce(([sum, from], to) => [sum + (from === to ? 0 : driveMinutes(data.drives, from, to) ?? Infinity), to], [0, startOf(trip)])[0];
  const turns = [plan];
  for (const place of data.places) {
    if (!isLocalStop(place) || place.example || plan.order.includes(place.id) || !suggestable(place, reach(trip), data.drives, startOf(trip))) continue;
    let best = null; // the day with this place in it, for one of the others, that drives least
    for (const out of plan.order.filter(id => isLocalStop(byId.get(id)))) {
      const rest = plan.order.filter(id => id !== out);
      for (let i = 0; i <= rest.length; i++) {
        const order = [...rest.slice(0, i), place.id, ...rest.slice(i)];
        if (road(order) >= Math.min(best ? road(best.order) : Infinity, road(plan.order) + RULES.shareDrive + 1)) continue; // quick to see, before timing the day
        const day = { ...comfyPlan(trip, order, data), order };
        if (asGood(day) && (!best || day.driving < best.driving)) best = day;
      }
    }
    if (best) turns.push(best);
  }
  return turns[(Math.floor(Date.parse(trip.date) / 864e5) + Math.floor(trip.arrive / 60)) % turns.length];
}

function search(trip, data) {
  const byId = placesById(data.places);
  const choices = data.places.filter(p => suggestable(p, reach(trip), data.drives, startOf(trip))
    && !(p.kind === 'fort' && p.status === 'check' && trip.depart - trip.arrive < RULES.fortDay)).map(p => p.id).sort();

  let top = null;
  // For each number of meals and festivals ("1|1": one meal and the festival), the plan with the
  // least driving, after local places and different kinds. Four minutes of waiting count as one of driving:
  // two minutes more in the car are worth an afternoon at the dunes instead of the cafe.
  const lean = new Map();
  let short = null; // the festival, for less time than we would like
  let withLocal = null; // the best day with somebody's own cafe, shop or farm in it
  const leanLocal = new Map(); // and, for days as good as that one, the one with the least driving
  const asGood = w => w.slice(0, 7).join('|'); // the same festival, taxi, meals and local places
  const leanScore = (plan, s) => [s[2], s[3], s[5], -(plan.driving + plan.idle / 4), plan.spare];
  const tryFrom = order => {
    if (order.length) {
      const plan = comfyPlan(trip, order, data);
      if (!plan.ok) return; // adding another place cannot rescue it
      if (!allInDaylight(plan, byId, trip.date)) return; // later places only make it later
      const s = score(plan, trip, byId), key = `${s[0]}|${s[1]}`, old = lean.get(key);
      if (plan.stops.some(x => isLocalStop(byId.get(x.id)))) {
        const w = [s[1], Number(taxiInTime(trip, plan)), -(plan.cut ?? 0), ...s]; // the festival first, and as long there as we can
        if (!withLocal || better(w, withLocal.score)) withLocal = { plan: { ...plan, order: [...order] }, score: w };
        const less = leanLocal.get(asGood(w));
        if (plan.stops.every(x => x.begin - x.arrive <= RULES.maxWait) && (!less || better(leanScore(plan, s), less.score))) leanLocal.set(asGood(w), { plan: { ...plan, order: [...order] }, score: leanScore(plan, s) });
      }
      if (plan.cut && s[1] && (!short || plan.stops.at(-1).leave > short.stops.at(-1).leave)) short = { ...plan, order: [...order] };
      if (plan.cut) return tryDeeper(order); // a shorter festival is only for making room for that one place
      if (!top || better(s, top.score)) top = { plan: { ...plan, order: [...order] }, score: s };
      if (plan.stops.every(x => x.begin - x.arrive <= RULES.maxWait) && (!old || better(leanScore(plan, s), old.score))) {
        lean.set(key, { plan: { ...plan, order: [...order] }, score: leanScore(plan, s) });
      }
    }
    tryDeeper(order);
  };
  const tryDeeper = order => {
    if (order.length === RULES.maxPlaces) return;
    for (const id of choices) if (!order.includes(id)) tryFrom([...order, id]);
  };
  tryFrom([]);
  if (!top) return { plan: short, other: null }; // a short time at the festival is better than no plan

  // No driving out, back to town and out again when a day just as good drives far less.
  const straight = withLocal && leanLocal.get(asGood(withLocal.score));
  if (straight && withLocal.plan.driving - straight.plan.driving > RULES.extraDrive) withLocal.plan = straight.plan;

  // First the same meals with less driving, then one meal fewer. Never fewer local places.
  const [fed, festival, local] = top.score;
  let plan = top.plan;
  for (const key of [`${fed}|${festival}`, `${fed - 1}|${festival}`]) {
    const lighter = lean.get(key);
    if (lighter && lighter.score[0] >= local && plan.driving - lighter.plan.driving > RULES.extraDrive) plan = lighter.plan;
  }
  // By road, the festival too when a shorter stay lets it in beside one local place, and nobody misses a meal for it.
  if (byRoad(trip) && withLocal && withLocal.score[0] > festival && taxiInTime(trip, withLocal.plan) && mealsFed(withLocal.plan, trip, byId).length >= mealsFed(plan, trip, byId).length) return { plan: withLocal.plan, other: null };
  // A day always has one local place in it, unless that would cost the festival.
  if (withLocal && !plan.stops.some(x => isLocalStop(byId.get(x.id))) && withLocal.score[0] >= festival) return { plan: withLocal.plan, other: null };
  return { plan, other: plan === top.plan ? null : top.plan };
}

// The busier day we did not suggest, and what it would cost: { plan, other, extra, adds, meal, at }.
// extra: minutes more driving. adds: places only in the busier day.
// meal: 'lunch' or 'dinner' if the busier day has a meal ours does not, eaten at place `at`.
export function busierDay(trip, data) {
  const { plan, other } = choosePlans(trip, data);
  if (!other) return null;
  const byId = placesById(data.places);
  const had = new Set(mealsFed(plan, trip, byId).map(m => m.meal[0]));
  const gained = mealsFed(other, trip, byId).find(m => !had.has(m.meal[0]));
  return {
    plan, other, extra: other.driving - plan.driving,
    adds: other.order.filter(id => !plan.order.includes(id)),
    meal: gained ? mealName(gained.meal) : null, at: gained?.id ?? null,
  };
}

// On a long day there is no need to rush: stay longer at every place, as long as
// nothing closes, nobody misses a meal and plenty of time is left over.
export function comfyPlan(trip, order, data, from = null) {
  const byId = placesById(data.places);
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
  const byId = placesById(data.places);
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
  const byId = placesById(data.places);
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

// ---------- which trains ----------

const NIGHT = 240; // a train home before 04:00 belongs to the night before
const SHORTEST = 60; // less than an hour between trains is no day out

// The trains in and home for one station on one date, as minutes, earliest first.
// A train home after midnight counts from the night before, so 00:55 is 1495.
export function timetable(trains, station, date) {
  const sorted = list => [...new Set(list)].sort((a, b) => a - b);
  const arrive = trains.filter(x => x.toStation === station && runsOn(x, date)).map(x => toMinutes(x.arrives));
  const home = trains.filter(x => x.fromStation === station).flatMap(x => {
    const at = toMinutes(x.departs), late = at < NIGHT;
    return runsOn(x, late ? addDays(date, 1) : date) ? [late ? at + DAY : at] : [];
  });
  return { arrive: sorted(arrive), home: sorted(home) };
}

// When the train home gets to Abu Dhabi, as minutes, or null when we do not know that train.
export function homeArrives(trip, trains) {
  if (byRoad(trip)) return null;
  const date = trip.depart >= DAY ? addDays(trip.date, 1) : trip.date;
  const x = trains.find(x => x.fromStation === trip.station && x.toStation === 'abu-dhabi' && runsOn(x, date) && toMinutes(x.departs) === trip.depart % DAY);
  return x?.arrives ? toMinutes(x.arrives) : null;
}

// Does this train home run on the date it really leaves? After a night's stay that is the next date: the 09:40 is
// offered with an evening train in only if it runs the next morning.
export const homeRuns = (trains, { station, date }, arrive, departs) => {
  const d = toMinutes(departs), leaves = d < NIGHT || d <= arrive ? addDays(date, 1) : date;
  return trains.some(x => x.fromStation === station && x.departs === departs && runsOn(x, leaves));
};

// A train time kept from another day (an old trip moved to today, or a new date picked) may not run on
// this date: 09:20 runs on Saturdays, not Mondays. Each time snaps to the nearest train that really runs
// that day, the train home to one at least an hour after the train in. Empty stays empty (the visitor
// picks), and a day with no timetable keeps the visitor's own times. Returns { arrive, depart } as text.
export function snapTrains(form, trains) {
  const { arrive, home } = timetable(trains, form.station, form.date);
  const nearest = (list, minutes) => list.reduce((best, x) => (Math.abs(x - minutes) < Math.abs(best - minutes) ? x : best));
  let a = toMinutes(form.arrive), d = toMinutes(form.depart);
  if (a !== null && arrive.length && !arrive.includes(a)) a = nearest(arrive, a);
  if (d !== null && home.length) {
    if (d < NIGHT || (a !== null && d <= a && homeRuns(trains, form, a, clockText(d)))) d += DAY; // 00:55 is the night after, 09:40 may be the morning after
    const later = a === null ? home : home.filter(h => h - a >= SHORTEST);
    if (later.length && !later.includes(d) && !(d >= DAY + NIGHT)) d = nearest(later, d);
  }
  return { arrive: a === null ? form.arrive : clockText(a), depart: d === null ? form.depart : clockText(d % DAY) };
}

// Things to say before the plan itself: no timetable for this day (the times are only the visitor's
// own, maybe from a ticket we cannot see), a train home the next morning, so a night to cover, or a day
// when opening hours change. Ramadan waits for the moon, so these dates are the expected ones.
const RAMADAN = { validFrom: '2027-02-08', validTo: '2027-03-09' };
const FRIDAY_PRAYER = 12 * 60 + 45; // every mosque in the UAE, since 2 January 2026
export function tripWarnings(trip, trains) {
  const { arrive, home } = timetable(trains, trip.station, trip.date);
  return [
    !byRoad(trip) && !arrive.length && !home.length && 'noTimetableDay',
    trip.depart >= DAY + NIGHT && 'overnight',
    weekdayAt(trip.date) === 'fri' && trip.arrive < FRIDAY_PRAYER && trip.depart > FRIDAY_PRAYER && 'fridayPrayer',
    runsOn(RAMADAN, trip.date) && 'ramadan',
  ].filter(Boolean);
}

// Every day out these trains allow: in, and home the same evening or just after midnight.
export function trainPairs(trains, station, date) {
  const { arrive, home } = timetable(trains, station, date);
  return arrive.flatMap(a => home.filter(h => h - a >= SHORTEST).map(h => ({ arrive: a, depart: h })));
}

// The festival you could visit from this station on this date, or null.
export const festivalFor = (trip, data) => data.places.find(p => p.kind === 'festival' && p.status === 'open'
  && runsOn(p, trip.date) && (!reach(trip) || !p.nearestStation || p.nearestStation === reach(trip))
  && driveMinutes(data.drives, startOf(trip), p.id) !== null) ?? null;

// Is there time for the festival with these trains, if you went for nothing else?
export const festivalFits = (trip, data, festival = festivalFor(trip, data)) =>
  !!festival && timePlan(trip, [festival.id], data).ok;

// "Which train should I buy?": every pair of trains, whether the festival fits (null: no festival
// that day), and the suggested day. Suggesting takes a moment, so `withPlans` can leave it for later.
export function trainChoices(base, trains, data, withPlans = true) {
  const festival = festivalFor(base, data);
  return trainPairs(trains, base.station, base.date).map(pair => {
    const trip = { ...base, ...pair };
    return { ...pair, trip, festival: festival ? festivalFits(trip, data, festival) : null,
      ...(withPlans && { plan: suggestPlan(trip, data) }) };
  });
}

// The shortest day out that still has time for the festival.
const shortest = (a, b) => (a.depart - a.arrive) - (b.depart - b.arrive) || a.depart - b.depart;
export const bestForFestival = choices => choices.filter(c => c.festival).sort(shortest)[0] ?? null;

// When the festival does not fit your trains, the trains that would make it fit.
// null: it fits, or there is no festival. { depart }: the same train in, a later one home.
// { arrive, depart }: other trains. {}: no trains that day leave time for it.
// `since`: today, the minute it is now. A train in that has gone is no advice; and somebody who is here already
// (a time that is no train's) only needs a later train home.
export function festivalFix(trip, trains, data, since = null) {
  const festival = festivalFor(trip, data);
  if (!festival || festivalFits(trip, data, festival)) return null;
  if (byRoad(trip)) return {}; // no train to change to: only a longer day helps
  const pairs = trainPairs(trains, trip.station, trip.date);
  if (since !== null && !pairs.some(p => p.arrive === trip.arrive)) {
    pairs.unshift(...timetable(trains, trip.station, trip.date).home.filter(h => h - trip.arrive >= SHORTEST).map(h => ({ arrive: trip.arrive, depart: h })));
  }
  const fits = pairs.filter(p => (since === null || (p.depart > since && (p.arrive === trip.arrive || p.arrive > since)))
    && festivalFits({ ...trip, ...p }, data, festival));
  const same = fits.find(p => p.arrive === trip.arrive && p.depart > trip.depart);
  if (same) return { depart: same.depart };
  const best = fits.sort(shortest)[0];
  return best ? { arrive: best.arrive, depart: best.depart } : {};
}

// How long the festival takes from your train in to a train home, and how long you have: { need, have }, in
// minutes. null when no length of day would do (it is closed then).
export function festivalNeeds(trip, data) {
  const festival = festivalFor(trip, data);
  for (let depart = trip.depart + 5; festival && depart <= trip.arrive + DAY; depart += 5) {
    if (festivalFits({ ...trip, depart }, data, festival)) return { need: depart - trip.arrive, have: trip.depart - trip.arrive };
  }
  return null;
}

// ---------- explaining a plan ----------

// Why a stop is in the plan, from our data, most useful first: [{ key, ...blanks }], at most two.
export function whyStop(trip, plan, i, data) {
  const byId = placesById(data.places);
  const stop = plan.stops[i], place = byId.get(stop.id);
  const meal = mealsFed(plan, trip, byId).find(m => m.id === stop.id);
  const close = latestLeave(place, trip.date, stop.begin);
  return [
    meal && { key: mealName(meal.meal) },
    place.localOwned === true && { key: 'local' },
    SIGHTS.has(place.kind) && !inDaylight(stop, trip.date, place) && { key: 'daylight' }, // only somebody who put it after dark needs telling
    !SIGHTS.has(place.kind) && Number.isFinite(close) && { key: 'openUntil', time: close },
  ].filter(Boolean).slice(0, 2);
}

// A place still open after your train, when it is the last train home that night: the festival
// is open until 02:00 on Fridays and Saturdays, the last train is 00:55. The closing time, or null.
// Only where we know several trains home: at Madinat Zayed we found just one, which may not be the last.
export function openAfterLastTrain(trip, stop, trains, data) {
  if (byRoad(trip)) return null;
  const place = data.places.find(p => p.id === stop.id);
  if (!place?.hours || SIGHTS.has(place.kind)) return null;
  const close = latestLeave(place, trip.date, stop.begin), { home } = timetable(trains, trip.station, trip.date);
  if (!Number.isFinite(close) || close <= trip.depart || home.length < 2 || home.some(h => h > trip.depart)) return null;
  return close;
}

// The same, but only for the last stop of the day: you leave a middle stop long before it closes,
// so its closing time says nothing about the train.
export const lastTrainNote = (trip, plan, i, trains, data) =>
  (i === plan.stops.length - 1 ? openAfterLastTrain(trip, plan.stops[i], trains, data) : null);
