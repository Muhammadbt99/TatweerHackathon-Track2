// About how many train visitors are in Liwa, hour by hour, on one day. Pure: data in, numbers out.
//
// Only published numbers go in (data/riders.json):
//   - Etihad Rail sold 120,000 tickets in its first 30 days, on lines that run 14 trains a day:
//     about 286 people a train, 71% of its 400 seats, on average over the week.
//   - Its trains sell out at weekends and peak times. If weekend trains are full (100%), the 71% week
//     average means weekday trains are about 60% full: (7 × 71% − 2 × 100%) / 5.
// The day is then played out RUNS times, as a simulation: each train's load varies a little, and each
// visitor goes home on a train picked at random from those leaving at least STAY minutes after they came.
// The middle run is "about"; the 10th and 90th of every 100 give the range. The random numbers are seeded
// by the date, so a day always shows the same answer. How full the trains are on a day: dayShare below.
import { timetable } from './planner.js';

export const STAY = 60;     // minutes: nobody turns round at once
export const RUNS = 200;
export const SPREAD = 0.15; // each train's load, up to 15 points either way of its average
const GROUP = 4;            // people travel in small groups; each group picks its own train home

export const perTrain = riders => Math.round(riders.tickets / riders.ticketDays / riders.networkTrainsPerDay);
export const weekAverage = riders => perTrain(riders) / riders.seats;
// weekend trains full; the weekdays carry the rest of the week's average
export const weekdayShare = riders => Math.max(0, (7 * weekAverage(riders) - 2) / 5);

// A small, seeded random number maker (mulberry32): the same date, the same numbers.
export function seeded(text) {
  let h = 1779033703 ^ text.length;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 3432918353), h = (h << 13) | (h >>> 19);
  return () => {
    h = (h + 0x6D2B79F5) | 0;
    let x = Math.imul(h ^ (h >>> 15), 1 | h);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

const at = (sorted, p) => sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];
export const STEP = 30; // minutes between the bars
const HOURS = Array.from({ length: 41 }, (_, i) => 360 + i * STEP); // 06:00 to 02:00, every half hour
const slot = minute => Math.min(HOURS.length, Math.max(0, Math.ceil((minute - HOURS[0]) / STEP)));

// One day, played out once: how many people are in Liwa every half hour, how many came, and on which train.
// A group reaches town 10 to 60 minutes after its train (a taxi, a walk), and sets off 30 to 90 minutes before
// its train home (the drive, and 20 minutes early at the station). Which train home it takes follows `homeLean`.
function playOnce({ arrive, home, seats, loads, homeLean, random }) {
  const change = new Array(HOURS.length + 1).fill(0); // +people when they come, −people when they go
  let came = 0;
  const perTrain = [];
  arrive.forEach((a, t) => {
    const load = Math.min(1, Math.max(0.05, loads[t] + (random() * 2 - 1) * SPREAD));
    const people = Math.round(seats * load);
    came += people;
    perTrain.push(people);
    const ways = home.filter(h => h >= a + STAY);
    const weights = ways.map(h => homeLean[home.indexOf(h)]), sum = weights.reduce((x, y) => x + y, 0);
    for (let left = people; left > 0; left -= GROUP) {
      const size = Math.min(GROUP, left);
      const reach = a + 10 + random() * 50;
      let leave = Infinity; // no train home: still here at the end of the day
      if (ways.length) {
        let r = random() * sum, i = 0;
        while (i < ways.length - 1 && (r -= weights[i]) > 0) i++;
        leave = Math.max(reach + STEP, ways[i] - 30 - random() * 60);
      }
      change[slot(reach)] += size;
      change[slot(leave)] -= size;
    }
  });
  let now = 0;
  return { came, perTrain, inTown: HOURS.map((_, i) => (now += change[i])) };
}

// An estimate is shown as one: 1,159 becomes 1,150, and a range opens outwards to round numbers.
export function roughly(n, way = 'round') {
  const step = n >= 1000 ? 50 : n >= 100 ? 10 : n >= 20 ? 5 : 1;
  return Math[way](n / step) * step;
}

// How full the trains are likely to be on a day, from its reasons (js/busy.js) and data/riders.json:
//   a weekend or a public holiday: sold out (Etihad Rail's trains sell out then on its other lines);
//   a workday: the weekday share worked out above;
//   the school break: 25% more holiday bookings (Go Now Tourism);
//   the day's top temperature: best near 21°C (Aylen et al. 2014), a point off for every degree away from it;
//   rain: fewer that day, and some of them come the next day instead (Aylen et al. 2014).
// How many points for a degree or a millimetre: our guess, and the page says so.
const rainCost = (w, g) => (w && w.rain >= 1 ? Math.min(g.rainMost, g.rainFirst + w.rain * g.rainPerMm) : 0);

export function dayShare(reasons, riders) {
  const has = key => reasons.some(r => r.key === key);
  const g = riders.assumptions ?? {};
  let share = has('weekend') || has('holiday') ? 1 : weekdayShare(riders);
  if (has('halfday')) share += (1 - share) * (g.halfDay ?? 0);
  if (has('school')) share *= g.school ?? 1;
  const w = reasons.weather;
  if (w && g.perDegree) {
    const off = Math.abs(w.max - g.bestTemperature) * g.perDegree;
    share -= Math.min(g.weatherMost, off);
    share -= rainCost(w, g);
  }
  share += rainCost(reasons.before, g) * (g.rainLater ?? 0); // put off yesterday, coming today
  return Math.min(1, Math.max(0.05, share));
}

// { trains, date, riders, station, peak, share } → { arrive, home, peak, share, about, low, high, upTo, hours, busiest, quietest }
// `peak`: a weekend or a holiday, when the trains sell out.
// `heat`: the day's top temperature. On a hot day fewer take the morning train and more come later (our guess,
// from Aylen et al. 2014: people avoid the hottest part of the day); the day's total stays the same.
export function dayVisitors({ trains, date, riders, station = 'liwa', peak = false, share = null, heat = null, runs = RUNS }) {
  const { arrive, home } = timetable(trains, station, date);
  share ??= peak ? 1 : weekdayShare(riders);
  // each date's own swing (data/riders.json, daySwing): days are never quite alike
  const swing = ((seeded(`swing|${date}`)() * 2) - 1) * (riders.assumptions?.daySwing ?? 0);
  share = Math.min(1, Math.max(0.05, share * (1 + swing)));
  const random = seeded(`${station}|${date}`);
  const g = riders.assumptions ?? {};
  const lean = heat === null ? 0 : Math.min(g.heatMost ?? 0, Math.max(0, (heat - (g.bestTemperature ?? 21)) * (g.heatShift ?? 0)));
  const morning = arrive.filter(a => a < 720).length, later = arrive.length - morning;
  const loads = arrive.map(a => (a < 720 ? share * (1 - lean) : share * (1 + (later ? lean * morning / later : 0))));
  // each date's own mix of which train home people choose: some days they stay late, some days they don't
  const pickHome = seeded(`home|${date}`);
  const homeLean = home.map(() => 0.6 + pickHome() * 0.8);
  const days = Array.from({ length: arrive.length ? runs : 1 }, () => playOnce({ arrive, home, seats: riders.seats, loads, homeLean, random }));
  const totals = days.map(d => d.came).sort((a, b) => a - b);
  const hours = HOURS.map((hour, i) => {
    const counts = days.map(d => d.inTown[i]).sort((a, b) => a - b);
    return { at: hour, about: at(counts, 0.5), low: at(counts, 0.1), high: at(counts, 0.9) };
  });
  const open = hours.filter(h => h.about > 0);
  const busiest = open.reduce((x, y) => (y.about > x.about ? y : x), open[0] ?? hours[0]);
  const quietest = open.reduce((x, y) => (y.about < x.about ? y : x), open[0] ?? hours[0]);
  const byTrain = arrive.map((time, i) => ({ at: time, about: at(days.map(d => d.perTrain?.[i] ?? 0).sort((x, y) => x - y), 0.5) }));
  return {
    arrive, home, peak, share, byTrain,
    about: at(totals, 0.5), low: at(totals, 0.1), high: at(totals, 0.9), upTo: arrive.length * riders.seats,
    hours, busiest, quietest,
  };
}
