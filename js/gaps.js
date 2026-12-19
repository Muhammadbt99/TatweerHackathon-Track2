// The gap map: "Where would a stall sell?"
// It finds the hours when train visitors are in Liwa with free time, but nothing of one kind
// (food and drink, a shop, something to do) is open within a short drive.
//
// Every function here is pure, like the planner: data in, numbers out. No screen, no clock, no network.
//
// We count TRAIN WINDOWS, NOT PEOPLE. A train window is one date and one pair of trains (in, and home).
// Nobody publishes passenger numbers, so "fits 74 train windows" means: on 74 (date, train pair)
// combinations a visitor COULD be here with nothing of this kind open. It does not mean 74 people.

import { RULES, daylightOn } from './rules.js';
import { DAY, addDays, clockText, toMinutes, weekdayAt } from './time.js';
import { choosePlans, driveMinutes, isFood, isSight, mustBeBack, runsOn, suggestable, trainPairs, visitStart } from './planner.js';

export const SLOT = 30; // minutes in one column of the heat strip
// "Nearby": there and back within RULES.extraDrive, the most extra driving the planner will add just to
// eat or to wait less. 45 / 2 = 22 minutes each way. Our drive times already include the 25% margin.
export const NEAR = Math.floor(RULES.extraDrive / 2);

export const NEEDS = ['food', 'shop', 'do', 'nothing']; // 'nothing': not food, not a shop, nothing to do
// Which kinds of place meet which need, from each place's own description in data/places.json:
// the Village has "food, craft market and shows"; the farm sells its dates and can be visited.
const MEETS = {
  food: isFood,
  shop: p => ['shop', 'souq', 'festival', 'farm'].includes(p.kind),
  do: p => ['fort', 'dunes', 'farm', 'festival'].includes(p.kind),
};
const KINDS = Object.keys(MEETS);

export const dayType = date => (['fri', 'sat'].includes(weekdayAt(date)) ? 'friSat' : 'sunThu');

const least = list => Math.min(...list.filter(x => x !== null));
const count = (list, key) => list.reduce((out, x) => ({ ...out, [key(x)]: (out[key(x)] ?? 0) + 1 }), {});

// ---------- the visitors: train windows ----------

// Every date any train in our data runs, first to last. Never "from today", so the answer never changes.
export function seasonDates(trains) {
  const from = trains.map(x => x.validFrom).filter(Boolean).sort()[0];
  const to = trains.map(x => x.validTo).filter(Boolean).sort().at(-1);
  const dates = [];
  for (let d = from; d && d <= to; d = addDays(d, 1)) dates.push(d);
  return dates;
}

// One window per date and train pair, at every open station. `from`..`to` is the visitor's free time:
// off the train and out of the station, until they must be back (the planner's own rules).
export function trainWindows(data, dates = seasonDates(data.trains)) {
  return data.stations.filter(s => s.status === 'open').flatMap(s => dates.flatMap(date =>
    trainPairs(data.trains, s.id, date).map(({ arrive, depart }) => ({
      id: `${s.id} ${date} ${clockText(arrive)}-${clockText(depart)}`, station: s.id, date, dayType: dayType(date),
      arrive, depart, from: arrive + RULES.leaveStation, to: mustBeBack({ depart }),
      // 'festival' or 'launch': the timetable of the train in
      timetable: data.trains.find(x => x.toStation === s.id && runsOn(x, date) && toMinutes(x.arrives) === arrive)?.timetable ?? null,
    }))));
}

// ---------- the places: areas and what is open ----------

const slug = text => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Places grouped by town ("Liwa desert", "Mezaira'a, Liwa"...). An area only counts if the planner may
// send visitors there: it has at least one place we would suggest. `near`: places within `reach` minutes.
export function areasOf(data, reach = NEAR) {
  const areas = new Map();
  for (const p of data.places) {
    if (!p.town || !p.nearestStation) continue;
    const id = slug(p.town);
    if (!areas.has(id)) areas.set(id, { id, station: p.nearestStation, town: { en: p.town, ar: p.townAr ?? p.town }, places: [] });
    areas.get(id).places.push(p.id);
  }
  const byId = new Map(data.places.map(p => [p.id, p]));
  const away = (area, id) => least(area.places.map(a => driveMinutes(data.drives, a, id)));
  return [...areas.values()]
    .map(a => ({
      ...a,
      draws: a.places.filter(id => suggestable(byId.get(id), a.station, data.drives)),
      in: least(a.places.map(id => driveMinutes(data.drives, a.station, id))),  // from the station
      out: least(a.places.map(id => driveMinutes(data.drives, id, a.station))), // back to it
      // like the planner: nothing near another station
      near: data.places.filter(p => (!p.nearestStation || p.nearestStation === a.station) && away(a, p.id) <= reach).map(p => p.id),
    }))
    .filter(a => a.draws.length && Number.isFinite(a.in) && Number.isFinite(a.out));
}

// Are two areas a short drive apart?
export const areasNear = (data, a, b, reach = NEAR) =>
  a.id === b.id || least(a.places.flatMap(x => b.places.map(y => driveMinutes(data.drives, x, y)))) <= reach;

// Is some minute of this slot in daylight? Forts and dunes have no door, only the sun.
const sun = new Map(); // date + day → [dawn, dusk] in minutes, worked out once
function daylit(date, slot) {
  const day = Math.floor(slot / DAY), key = `${date}+${day}`;
  if (!sun.has(key)) sun.set(key, daylightOn(addDays(date, day)).map(toMinutes));
  const [dawn, dusk] = sun.get(key);
  return slot - day * DAY < dusk && slot + SLOT - day * DAY > dawn;
}

// 'open', 'maybe' or 'closed' at some minute of the slot starting at `slot` (minutes since midnight of `date`).
// 'open' only for places the planner may suggest, with their published hours (the Village from 16:00,
// and only on its festival dates) or daylight for forts and dunes. 'maybe': a place we have not confirmed,
// or one with no published hours. We never count a 'maybe' as open: it is named on the gap instead.
export function placeState(place, date, slot, station, drives) {
  if (place.status === 'closed' || !runsOn(place, date)) return 'closed';
  if (isSight(place) && !daylit(date, slot)) return 'closed';
  if (place.hours && visitStart(place, date, slot, 1, SLOT - 1) === null) return 'closed';
  if (!place.hours && !isSight(place)) return 'maybe';
  return suggestable(place, station, drives) ? 'open' : 'maybe';
}

// ---------- the gap map ----------

// windows: who could be in each area when. Pass `dayType` ('sunThu' or 'friSat') to look at those days only.
// reach: how far "nearby" is, in minutes each way.
export function gapMap(data, { reach = NEAR, dates, dayType: only = null } = {}) {
  const all = trainWindows(data, dates);
  const windows = only ? all.filter(w => w.dayType === only) : all;
  const areas = areasOf(data, reach);
  const byId = new Map(data.places.map(p => [p.id, p]));

  // The columns: every half hour that any visitor is free.
  const first = Math.floor(Math.min(...all.map(w => w.from)) / SLOT) * SLOT;
  const last = Math.ceil(Math.max(...all.map(w => w.to)) / SLOT) * SLOT;
  const slots = Array.from({ length: (last - first) / SLOT }, (_, i) => first + i * SLOT);

  // Small answers are worked out once: a table per (thing, date), indexed by the slot's column.
  const memo = fn => {
    const tables = new Map();
    return (thing, date, slot) => {
      let byDate = tables.get(thing);
      if (!byDate) tables.set(thing, byDate = new Map());
      let row = byDate.get(date);
      if (!row) byDate.set(date, row = new Array(slots.length).fill(undefined));
      const i = (slot - first) / SLOT;
      return row[i] ??= fn(thing, date, slot);
    };
  };
  // Every place has a nearestStation (scripts/check-data.js makes sure), and "nearby" never crosses stations.
  const state = memo((place, date, slot) => placeState(place, date, slot, place.nearestStation, data.drives));
  // What is open near an area at one slot of one date: per need, dead (nothing open) and the maybes.
  const supply = memo((area, date, slot) => {
    const here = area.near.map(id => [byId.get(id), state(byId.get(id), date, slot)]);
    const out = { dead: {}, maybe: {} };
    for (const need of KINDS) {
      const mine = here.filter(([p]) => MEETS[need](p));
      out.dead[need] = !mine.some(([, x]) => x === 'open');
      out.maybe[need] = mine.filter(([, x]) => x === 'maybe').map(([p]) => p.id);
    }
    out.dead.nothing = KINDS.every(n => out.dead[n]);
    out.maybe.nothing = [...new Set(KINDS.flatMap(n => out.maybe[n]))].sort();
    return out;
  });

  const strips = [], gaps = [];
  const signatures = { sunThu: new Set(), friSat: new Set() };
  for (const area of areas) {
    // Where each window's visitor could be in this area: whole slots from `lo` up to `hi`,
    // after the drive there and before the drive back.
    const reachable = list => list.filter(w => w.station === area.station).map(w => ({
      ...w, lo: Math.ceil((w.from + area.in) / SLOT) * SLOT, hi: Math.floor((w.to - area.out) / SLOT) * SLOT,
    })).filter(w => w.hi > w.lo);
    const everyone = reachable(all), mine = reachable(windows);
    const isHere = (w, s) => s >= w.lo && s < w.hi;
    // the slots anyone could be here, on any day: only these can be a gap
    const present = slots.filter(s => everyone.some(w => isHere(w, s)));
    const dates = [...new Set(mine.map(w => w.date))];

    for (const need of NEEDS) {
      const dead = (date, s) => supply(area, date, s).dead[need];
      // the open hours, date by date, to compare Sun–Thu with Fri–Sat
      for (const date of new Set(everyone.map(w => w.date))) {
        signatures[dayType(date)].add(`${area.id}|${need}|${present.map(s => +dead(date, s)).join('')}`);
      }
      // the heat strip: per slot, windows with a visitor here, and those of them with nothing open
      strips.push({ area: area.id, need, cells: slots.map(s => {
        const here = mine.filter(w => isHere(w, s));
        return { at: s, present: here.length, dead: here.filter(w => dead(w.date, s)).length };
      }) });

      // Candidate gaps: each run of dead slots on some date. Dates with the same open hours give the same run.
      const runs = new Map();
      const add = (start, end) => runs.set(`${start}-${end}`, [start, end]);
      for (const date of dates) {
        let start = null, prev = null;
        for (const s of present) {
          const on = dead(date, s);
          if (start !== null && (!on || s !== prev + SLOT)) { add(start, prev + SLOT); start = null; }
          if (on && start === null) start = s;
          prev = s;
        }
        if (start !== null) add(start, prev + SLOT);
      }
      for (const [start, end] of runs.values()) {
        const runSlots = present.filter(s => s >= start && s < end);
        const deadAll = new Map(dates.map(d => [d, runSlots.every(s => dead(d, s))]));
        // A window fits the gap if its visitor can be here during it, on a date the whole run is dead.
        const fits = mine.filter(w => w.lo < end && start < w.hi && deadAll.get(w.date));
        if (fits.length) gaps.push(describe({ supply, state, data, byId }, area, need, start, end, fits, runSlots, isHere));
      }
    }
  }
  // Do Sun–Thu and Fri–Sat ever have different open hours while visitors are about? Not just more days.
  const differ = [...signatures.sunThu].some(x => !signatures.friSat.has(x)) || [...signatures.friSat].some(x => !signatures.sunThu.has(x));

  // Gaps we are sure of come first. A gap that one unchecked place could fill completely comes after them:
  // one phone call could prove it wrong. Then the most train windows first.
  const order = (a, b) => a.dependsOnUnchecked - b.dependsOnUnchecked || b.windows - a.windows
    || NEEDS.indexOf(a.need) - NEEDS.indexOf(b.need)
    || areas.findIndex(x => x.id === a.area) - areas.findIndex(x => x.id === b.area) || a.start - b.start || a.end - b.end;
  gaps.sort(order);
  const ranked = needs => rank(gaps.filter(g => needs.includes(g.need)), areas, data, reach);

  return {
    slots, areas, strips, gaps,
    top: ranked(STALL),    // a stall's chances: nothing to eat, drink or buy (what claim 2 asks locals about)
    todo: ranked(['do']),  // nothing to do: shown apart, outside claim 2
    overall: ranked(NEEDS), // everything together, for the record
    windows: {
      total: windows.length, byStation: count(windows, w => w.station), byDayType: count(windows, w => w.dayType),
      byTimetable: count(windows, w => w.timetable),
    },
    dates: [...new Set(windows.map(w => w.date))],
    reach, dayType: only, dayTypesDiffer: differ,
  };
}

// The needs a stall can meet. 'nothing' is always also "no food", so it only ever folds into a food gap.
export const STALL = ['food', 'shop', 'nothing'];

// The ranking, from gaps already in order. Two kinds of folding, so no chance is counted twice:
// - the same area, hours and windows for another need is the same row: "food and drink, and shops"
// - the same need (or 'nothing') at overlapping hours, for the same station's trains, in the same area or one a
//   short drive away, is the same chance seen again: it goes into the bigger row as `related`
function rank(gaps, areas, data, reach) {
  const areaOf = id => areas.find(a => a.id === id);
  const twin = (x, g) => x.area === g.area && x.start === g.start && x.end === g.end && x.windows === g.windows;
  const top = [];
  for (const g of gaps) {
    const same = top.find(h => twin(h, g) && h.station === g.station && h.dependsOnUnchecked === g.dependsOnUnchecked);
    if (same) {
      same.needs.push(g.need);
      same.maybe = [...new Set([...same.maybe, ...g.maybe])].sort();
      continue;
    }
    const host = top.find(h => h.station === g.station && (h.needs.includes(g.need) || g.need === 'nothing')
      && [h, ...h.related].some(x => x.start < g.end && g.start < x.end) && areasNear(data, areaOf(h.area), areaOf(g.area), reach));
    if (host) {
      const again = host.related.find(x => twin(x, g));
      if (again) again.needs.push(g.need);
      else host.related.push({ area: g.area, needs: [g.need], start: g.start, end: g.end, windows: g.windows, days: g.days.n,
        dependsOnUnchecked: g.dependsOnUnchecked });
      continue;
    }
    top.push({ ...g, needs: [g.need], related: [] });
  }
  return top.map((g, i) => ({ ...g, rank: i + 1 }));
}

// Everything a person needs to judge one gap: which trains, which days, the busiest half hour, and
// the places nearby that might be open but that we have not confirmed.
function describe(ctx, area, need, start, end, fits, runSlots, isHere) {
  const { supply, state, data, byId } = ctx;
  const pairs = new Map();
  for (const w of fits) {
    const key = `${w.arrive}-${w.depart}`;
    pairs.set(key, { arrive: w.arrive, depart: w.depart, n: (pairs.get(key)?.n ?? 0) + 1 });
  }
  const dates = [...new Set(fits.map(w => w.date))].sort();
  const busiest = runSlots.map(s => ({ at: s, n: fits.filter(w => isHere(w, s)).length }))
    .reduce((a, b) => (b.n > a.n ? b : a));
  const cells = dates.flatMap(d => runSlots.map(s => supply(area, d, s)));
  const maybe = [...new Set(cells.flatMap(c => c.maybe[need]))].sort();
  // The nearest place of this kind that IS open at some point in the gap, however far: how far "nearby"
  // would have to stretch before this gap disappeared. Only places for the same station's visitors.
  const away = id => least(area.places.map(a => driveMinutes(data.drives, a, id)));
  const nearest = need === 'nothing' ? null : data.places
    .filter(p => MEETS[need](p) && (!p.nearestStation || p.nearestStation === area.station)
      && dates.some(d => runSlots.some(s => state(p, d, s) === 'open')))
    .map(p => ({ id: p.id, minutes: away(p.id) })).filter(x => Number.isFinite(x.minutes))
    .sort((a, b) => a.minutes - b.minutes || a.id.localeCompare(b.id))[0] ?? null;
  return {
    id: `${area.id}:${need}:${clockText(start)}-${clockText(end)}`,
    area: area.id, station: area.station, need, start, end,
    windows: fits.length, // train windows (date × train pair), NOT people
    busiest,
    pairs: [...pairs.values()].sort((a, b) => a.arrive - b.arrive || a.depart - b.depart),
    days: { n: dates.length, first: dates[0], last: dates.at(-1), ...count(dates, dayType), dates },
    maybe,     // places nearby that might be open, but that we have not checked
    // true: an unchecked place might be open at every half hour of this gap, so one phone call could erase it
    dependsOnUnchecked: cells.every(c => c.maybe[need].length > 0),
    nearest: nearest && byId.has(nearest.id) ? nearest : null,
  };
}

// ---------- a check against the planner ----------

// What our own planner suggests for every train pair on one date: where people are, and how long they wait.
// This is how we found the long-day problem: hours to fill before the Village opens at 16:00, and no food near the dunes.
export function plannerDays(data, date) {
  return data.stations.filter(s => s.status === 'open').flatMap(s => trainPairs(data.trains, s.id, date).map(pair => {
    const trip = { station: s.id, date, ...pair, backBefore: RULES.backBefore, people: 2 };
    const { plan, other } = choosePlans(trip, data.plan);
    const stops = p => p?.stops.map(x => ({ id: x.id, begin: x.begin, leave: x.leave })) ?? [];
    return { station: s.id, date, ...pair, stops: stops(plan), idle: plan?.idle ?? 0,
      other: other ? { stops: stops(other), idle: other.idle, extraDrive: other.driving - plan.driving } : null };
  }));
}

// ---------- words for a gap card (js/gaps-page.js turns these into text) ----------

// The days line, built only from parts that are not zero, so it never reads "0 Fri–Sat":
// [{ key: 'sunThuDays', n: 12 }, { key: 'friSatDays', n: 4 }], or [{ key: 'allSunThu' }].
export function daySplit({ sunThu = 0, friSat = 0 } = {}) {
  if (!sunThu && !friSat) return [];
  if (!friSat) return [{ key: 'allSunThu' }];
  if (!sunThu) return [{ key: 'allFriSat' }];
  return [{ key: 'sunThuDays', n: sunThu }, { key: 'friSatDays', n: friSat }];
}

// A next step for a young local: an idea that fits the kind of gap, what to check first (the places we
// have not checked, by name), and who to talk to. Kept generic on purpose: we know no permit names or fees.
export function nextStep(gap) {
  return {
    idea: `do.${gap.needs?.[0] ?? gap.need}`,
    check: gap.maybe.length ? { key: 'checkFirst', places: gap.maybe } : { key: 'checkLook', places: [] },
    talk: 'talkTo',
  };
}
