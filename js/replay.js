// "Will it get you back for your train?" (numbers.html): every train in and train home in our timetable, planned
// the way the app plans it, then walked through again with slower drives. Nothing is sent and nothing is stored:
// the visitor's own device works it out from the same data files as the planner.
import { suggestPlan, driveMinutes } from './planner.js';
import { trainWindows } from './gaps.js';
import { RULES } from './rules.js';

export const SLOWER = [0, 10, 25, 50]; // percent longer that every drive takes
export const EARLY = 20;               // "on time": at the station at least this many minutes before the train

const tripOf = pair => ({ station: pair.station, date: pair.date, arrive: pair.arrive, depart: pair.depart, backBefore: RULES.backBefore, people: 2 });

// The slow part, one pair of trains at a time, so a page can stop for breath between them.
// Each step gives { trip, stops, all }: stops is null if no plan fits, and that pair counts as not on time.
export function* planPairs(data) {
  const pairs = trainWindows(data);
  for (const pair of pairs) {
    const trip = tripOf(pair);
    yield { trip, stops: suggestPlan(trip, data.plan)?.stops ?? null, all: pairs.length };
  }
}

// When you are back at the station if every drive takes `slower` percent longer. You stay as long as planned at
// each stop, and if you get there early you wait for the planned time.
export function backAt({ trip, stops }, drives, slower) {
  const drive = (a, b) => driveMinutes(drives, a, b) * (1 + slower / 100);
  let now = trip.arrive + RULES.leaveStation, here = trip.station;
  for (const stop of stops) {
    now = Math.max(now + drive(here, stop.id), stop.begin) + (stop.leave - stop.begin);
    here = stop.id;
  }
  return now + drive(here, trip.station);
}

// The quick part: the same plans, counted again for another speed.
export const countOnTime = (planned, drives, slower) => ({
  pairs: planned.length,
  onTime: planned.filter(p => p.stops && backAt(p, drives, slower) <= p.trip.depart - EARLY).length,
});

// All of it at once.
export const replay = (data, slower = 0) => countOnTime([...planPairs(data)], data.drives, slower);
