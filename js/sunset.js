// Staying for the sunset at Tal Moreeb. The planner stops sending people to a dune at 17:40, the earliest sunset of the
// season (js/rules.js). Somebody who asks for the sunset gets that date's own time, worked out here, with no network.
import { comfyPlan, inTheDark, runsOn, suggestable } from './planner.js';
import { RULES, goesBack, startOf } from './rules.js';
import { clockText } from './time.js';

export const DUNE = 'tal-moreeb';
const LAT = 22.9805, LON = 53.7866; // Tal Moreeb (data/places.json)
const AFTER = 5; // stay this long after the sun has gone: it is still light
const STAYS = [60, 45, 30]; // minutes at the dune, the longest that fits
const LONGEST = 180; // nobody is asked to sit longer than this somewhere to wait for the sun

// The common sunset equation (as NOAA publishes it), in minutes of the UAE's day. tests/sunset.test.js checks it against
// the published times in docs/sources.md (tad-sun-moreeb).
export function sunsetAt(date) {
  const rad = Math.PI / 180, century = (Date.parse(`${date}T14:00:00Z`) / 86400000 + 2440587.5 - 2451545) / 36525;
  const long = (280.46646 + century * 36000.76983) % 360, mean = 357.52911 + 35999.05029 * century, orbit = 0.016708634 - 0.000042037 * century;
  const centre = Math.sin(mean * rad) * (1.914602 - 0.004817 * century) + Math.sin(2 * mean * rad) * 0.019993;
  const seen = long + centre - 0.00569, tilt = 23.439 - 0.0130042 * century;
  const down = Math.asin(Math.sin(tilt * rad) * Math.sin(seen * rad)), y = Math.tan(tilt / 2 * rad) ** 2;
  const equation = 4 / rad * (y * Math.sin(2 * long * rad) - 2 * orbit * Math.sin(mean * rad) + 4 * orbit * y * Math.sin(mean * rad) * Math.cos(2 * long * rad)
    - y * y / 2 * Math.sin(4 * long * rad) - 1.25 * orbit * orbit * Math.sin(2 * mean * rad));
  const half = Math.acos(Math.cos(90.833 * rad) / (Math.cos(LAT * rad) * Math.cos(down)) - Math.tan(LAT * rad) * Math.tan(down)) / rad;
  return Math.round(720 - 4 * (LON - half) - equation + 240);
}

// The planner's data for somebody who stays for the sunset: the dune is "open" only for those minutes, so the planner
// keeps them longer at the places before it, as it does for any place that opens later. `sunset`: { date, minutes }.
const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
export function withSunset(data, sunset) {
  if (!sunset) return data;
  const end = sunsetAt(sunset.date) + AFTER, hours = [[clockText(end - sunset.minutes), clockText(end)]];
  return { ...data, places: data.places.map(p => (p.id !== DUNE ? p
    : { ...p, minutes: sunset.minutes, dusk: clockText(end), hours: Object.fromEntries(DAYS.map(d => [d, hours])) })) };
}

// The day with the sunset in it: { order, minutes, dropped }, or null when it does not truly fit. The dune comes last, or
// just before the festival, which is next door and lit. `data`: the planner's own, without a sunset in it.
// `since`: the minute it is now, when the trip is today. `keepers`: places that never give way, such as a saved one.
export function sunsetPlan(trip, order, data, since = null, keepers = []) {
  const dune = data.places.find(p => p.id === DUNE), byId = new Map(data.places.map(p => [p.id, p])), sun = sunsetAt(trip.date);
  if (!dune || dune.closedOn === trip.date || !runsOn(dune, trip.date) || !suggestable(dune, trip.station, data.drives, startOf(trip))) return null;
  if (since !== null && since > sun - STAYS.at(-1)) return null;
  const rest = order.filter(id => id !== DUNE), festival = id => byId.get(id)?.kind === 'festival';
  const now = comfyPlan(trip, order, data), most = Math.max(LONGEST, ...now.stops.map(s => s.leave - s.begin));
  const before = new Set(inTheDark(now, byId, trip.date));
  let best = null;
  for (let mask = 0; mask < 2 ** rest.length; mask++) {
    const keep = rest.filter((_, i) => mask & (1 << i)), dropped = rest.filter(id => !keep.includes(id));
    if (dropped.length > 1 || dropped.some(id => festival(id) || keepers.includes(id))) continue; // it is an extra, not a new day
    const orders = [[...keep, DUNE], ...(keep.some(festival) ? [[...keep.filter(id => !festival(id)), DUNE, ...keep.filter(festival)]] : [])];
    for (const option of orders) for (const minutes of STAYS) {
      const plan = comfyPlan(trip, option, withSunset(data, { date: trip.date, minutes }));
      if (!plan.ok || (goesBack(trip) && plan.spare < RULES.taxiWait)) continue;
      const at = plan.stops.find(s => s.id === DUNE);
      if (at.leave !== sun + AFTER || plan.stops.some(s => s.begin - s.arrive > RULES.maxWait || (!festival(s.id) && s.leave - s.begin > most))) continue;
      if (inTheDark(plan, byId, trip.date).some(id => id !== DUNE && !before.has(id))) continue;
      const there = plan.stops.filter(s => festival(s.id)).reduce((sum, s) => sum + s.leave - s.begin, 0);
      const score = [-dropped.length, there, minutes], i = best ? score.findIndex((n, k) => n !== best.score[k]) : 0;
      if (!best || (i >= 0 && score[i] > best.score[i])) best = { order: option, minutes, dropped, score };
    }
  }
  if (!best) return null;
  const { score, ...found } = best;
  return found;
}
