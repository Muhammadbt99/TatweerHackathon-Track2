// About how many train visitors are in Liwa, hour by hour, on one day. Pure: data in, numbers out.
//
// Only published numbers go in. Etihad Rail sold 120,000 tickets in its first 30 days, about 4,000 a day,
// on lines that run 14 trains a day: about 286 people a train, on average. A train has 400 seats.
// So "about" uses the network average, and "up to" uses every seat. Weather and holidays move a day up or
// down the list (js/busy.js), but never change these numbers: nobody publishes by how much.
import { timetable } from './planner.js';

export const STAY = 60;

export const perTrain = riders => Math.round(riders.tickets / riders.ticketDays / riders.networkTrainsPerDay);

// { trains, date, riders, station, peak } → { arrive, home, each, about, upTo, hours: [{ at, about }], busiest, quietest }
// `peak`: a weekend or a holiday. Etihad Rail's trains sell out then on its other lines, so every seat counts.
export function dayVisitors({ trains, date, riders, station = 'liwa', peak = false }) {
  const { arrive, home } = timetable(trains, station, date);
  const each = peak ? riders.seats : perTrain(riders);
  // From 6 in the morning to 2 at night, on the hour: everyone who has got off, less everyone who has left.
  // A train home only takes people who came at least STAY minutes before it: nobody turns round at once.
  const hours = [];
  for (let at = 6 * 60; at <= 26 * 60; at += 60) {
    let came = 0;
    const events = [...arrive.map(a => ({ at: a, in: true })), ...home.map(h => ({ at: h, in: false }))]
      .filter(e => e.at <= at).sort((x, y) => x.at - y.at || (x.in ? -1 : 1));
    for (const e of events) {
      if (e.in) came += each;
      else if (e.at === home.at(-1)) came = 0; // the last train home takes everyone still here
      else came -= Math.min(each, arrive.filter(a => a <= e.at - STAY).length ? came : 0);
    }
    hours.push({ at, about: Math.max(0, came) });
  }
  const open = hours.filter(h => h.about > 0);
  const busiest = open.reduce((x, y) => (y.about > x.about ? y : x), open[0] ?? hours[0]);
  // the quietest hour while visitors are about, which is when a stall could close or restock
  const quietest = open.reduce((x, y) => (y.about < x.about ? y : x), open[0] ?? hours[0]);
  return { arrive, home, each, peak, about: arrive.length * each, upTo: arrive.length * riders.seats, hours, busiest, quietest };
}
