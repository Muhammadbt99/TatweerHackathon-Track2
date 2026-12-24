// "Which train should I buy?", the festival, the last train and the long day, checked on our real data.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { shape } from '../js/data.js';
import * as p from '../js/planner.js';
import { taxiEstimate } from '../js/rides.js';
import { toMinutes, departAfter } from '../js/time.js';
import { RULES } from '../js/rules.js';

const read = name => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), 'utf8'));
const data = shape(...['stations', 'places', 'rides', 'drive-times'].map(read));
const byId = new Map(data.places.map(x => [x.id, x]));
const SAT = '2026-12-19', THU = '2026-12-17', FRI = '2026-12-18';
const trip = (arrive, depart, date = SAT) => {
  const a = toMinutes(arrive);
  return { station: 'liwa', date, arrive: a, depart: departAfter(a, toMinutes(depart)), backBefore: 30, people: 4 };
};
const fix = (a, b, date) => p.festivalFix(trip(a, b, date), data.trains, data.plan);

test('15:30 to 19:20 has no time for the festival, and the 21:20 home would', () => {
  assert.equal(p.festivalFits(trip('15:30', '19:20'), data.plan), false);
  assert.deepEqual(fix('15:30', '19:20'), { depart: toMinutes('21:20') });
  assert.equal(fix('15:30', '21:20'), null, '15:30 to 21:20 fits');
});

test('it says how long the festival takes, and how long you have', () => {
  const t = trip('15:30', '19:20'), { need, have } = p.festivalNeeds(t, data.plan);
  assert.equal(have, 230);
  assert.ok(need > have);
  assert.ok(p.festivalFits({ ...t, depart: t.arrive + need }, data.plan), 'that long is enough');
  assert.ok(!p.festivalFits({ ...t, depart: t.arrive + need - 5 }, data.plan), 'and it is the least');
});

test('arriving 18:40, the festival needs the 00:55; arriving 16:45 it does not', () => {
  assert.equal(fix('16:45', '21:20'), null);
  assert.deepEqual(fix('18:40', '21:20'), { depart: 1440 + 55 });
  assert.equal(fix('18:40', '00:55'), null);
});

test('the 00:55 counts as the next day, and nobody is sent home the next morning', () => {
  const pairs = p.trainPairs(data.trains, 'liwa', SAT);
  assert.ok(pairs.some(x => x.depart === 1440 + 55));
  assert.ok(pairs.every(x => x.depart > x.arrive && x.depart < 1440 + 240), 'no 09:40 the next morning');
  assert.equal(pairs.length, 11);
});

for (const date of [THU, FRI, SAT]) {
  test(`on ${date}, the grid and the suggested day agree about the festival`, () => {
    for (const c of p.trainChoices({ station: 'liwa', date, people: 4, backBefore: 30 }, data.trains, data.plan)) {
      assert.equal(c.plan?.order.includes('liwa-village') ?? false, c.festival, `${c.arrive} to ${c.depart}`);
      if (c.plan) assert.ok(taxiEstimate(c.trip, c.plan, data.rides, data.drives.km).high > 0);
    }
  });
}

test('the shortest day with the festival is 16:45 to 21:20', () => {
  const best = p.bestForFestival(p.trainChoices({ station: 'liwa', date: SAT, people: 4, backBefore: 30 }, data.trains, data.plan, false));
  assert.deepEqual([best.arrive, best.depart], [toMinutes('16:45'), toMinutes('21:20')]);
});

test('no festival advice before it opens, after it closes, or at Madinat Zayed', () => {
  assert.equal(fix('15:30', '19:20', '2026-12-10'), null);
  assert.equal(fix('15:30', '19:20', '2027-01-03'), null);
  assert.ok(p.trainChoices({ station: 'liwa', date: '2027-01-03', people: 2 }, data.trains, data.plan, false).every(c => c.festival === null));
  const mz = { station: 'madinat-zayed', date: SAT, arrive: toMinutes('15:02'), depart: toMinutes('19:46'), backBefore: 30, people: 2 };
  assert.equal(p.festivalFix(mz, data.trains, data.plan), null);
});

// --- the long day (found in testing: Moreeb, back to town for lunch, Moreeb again) ---

for (const [a, b] of [['09:20', '21:20'], ['09:20', '00:55']]) {
  test(`the long day ${a} to ${b} does not zig-zag`, () => {
    const t = trip(a, b), plan = p.suggestPlan(t, data.plan);
    assert.ok(plan.driving <= (t.depart - t.arrive) / 5, `${plan.driving} min driving`);
    // no other order of the same places saves more than our limit
    const orders = list => (list.length < 2 ? [list] : list.flatMap((x, i) => orders(list.filter((_, j) => j !== i)).map(rest => [x, ...rest])));
    for (const order of orders(plan.order)) {
      const other = p.comfyPlan(t, order, data.plan);
      if (other.ok) assert.ok(plan.driving - other.driving <= RULES.extraDrive, order.join(' > '));
    }
    assert.equal(p.mealsNeeded(t).length, 2);
    assert.ok(plan.order.includes('liwa-village') && plan.order.some(id => byId.get(id).localOwned === true));
  });
}

// A tighter version of "a long day ... is not mostly driving" in real-data.test.js, whose limit let 219 minutes through.
test('the 09:20 to 19:20 day is mostly time in places, not in a taxi', () => {
  const t = trip('09:20', '19:20', '2026-12-12'), plan = p.suggestPlan(t, data.plan);
  const there = plan.stops.reduce((sum, s) => sum + s.leave - s.begin, 0);
  assert.ok(there > plan.driving * 2, `${there} min there, ${plan.driving} min driving`);
  assert.ok(plan.driving <= (t.depart - t.arrive) / 4, `${plan.driving} min driving in a ${t.depart - t.arrive} min day`);
});

test('the long day offers the busier day, and says what it costs', () => {
  const t = trip('09:20', '21:20'), busy = p.busierDay(t, data.plan);
  assert.ok(busy.other.idle < busy.plan.idle);
  assert.equal(busy.extra, busy.other.driving - busy.plan.driving);
  assert.ok(busy.extra > RULES.extraDrive);
  const cost = x => taxiEstimate(t, x, data.rides, data.drives.km);
  assert.ok(cost(busy.other).low > cost(busy.plan).low);
});

test('the long day: lunch in town, then the dunes, then the festival beside them', () => {
  const plan = p.suggestPlan(trip('09:20', '21:20'), data.plan);
  assert.deepEqual(plan.order.slice(-3), ['almaha-cafe', 'tal-moreeb', 'liwa-village']);
  const [cafe, dunes, village] = plan.stops.slice(-3);
  assert.ok(cafe.leave >= toMinutes('12:15'), 'still there for lunch');
  assert.ok(dunes.leave <= village.begin && village.begin === toMinutes('16:00'));
});

test('no suggested day leaves you hours in one place, waiting for the next to open', () => {
  for (const date of [SAT, '2026-12-21']) {
    for (const pair of p.trainPairs(data.trains, 'liwa', date)) {
      const plan = p.suggestPlan({ station: 'liwa', date, backBefore: 30, people: 2, ...pair }, data.plan);
      for (const s of plan?.stops ?? []) {
        const stay = s.leave - s.begin, most = Math.max(byId.get(s.id).minutes * RULES.longStay, 180);
        assert.ok(stay <= most, `${date} ${pair.arrive}-${pair.depart}: ${stay} min at ${s.id}`);
        assert.equal(p.visitStart(byId.get(s.id), date, s.begin, stay, 0), s.begin, `${s.id} is open the whole time`);
      }
    }
  }
});

test('a short day has nothing to trade', () => {
  assert.equal(p.busierDay(trip('15:30', '19:20'), data.plan), null);
});

// --- the festival is open after the last train on Fridays and Saturdays ---

const lateNote = (date, depart) => {
  const t = trip('18:40', depart, date), plan = p.suggestPlan(t, data.plan);
  const stop = plan.stops.find(s => s.id === 'liwa-village');
  return stop ? p.openAfterLastTrain(t, stop, data.trains, data.plan) : 'no festival in the plan';
};

test('Friday and Saturday: open until 02:00, but the last train is 00:55', () => {
  assert.equal(lateNote(FRI, '00:55'), 1440 + 120);
  assert.equal(lateNote(SAT, '00:55'), 1440 + 120);
});

test('Thursday: it closes at midnight, so nothing to say', () => {
  assert.equal(lateNote(THU, '00:55'), null);
});

test('the last-train note is only for the last stop of the day', () => {
  // Found in review: Almaha Cafe, left at 18:25, said "open until 02:00, but the last train is 00:55".
  for (const date of [THU, FRI, SAT]) {
    const t = trip('15:30', '00:55', date), plan = p.suggestPlan(t, data.plan);
    plan.stops.forEach((stop, i) => {
      const note = p.lastTrainNote(t, plan, i, data.trains, data.plan);
      if (i < plan.stops.length - 1) assert.equal(note, null, `${date}: ${stop.id} is not the last stop`);
    });
  }
});

test('no last-train note where we know only one train home (Madinat Zayed)', () => {
  const t = { station: 'madinat-zayed', date: SAT, arrive: toMinutes('15:02'), depart: toMinutes('19:46'), backBefore: 30, people: 2 };
  const plan = p.suggestPlan(t, data.plan);
  if (plan) plan.stops.forEach((_, i) => assert.equal(p.lastTrainNote(t, plan, i, data.trains, data.plan), null));
});

test('why each stop: from our data', () => {
  const t = trip('15:30', '21:20'), plan = p.suggestPlan(t, data.plan);
  const keys = plan.stops.map((_, i) => p.whyStop(t, plan, i, data.plan).map(r => r.key));
  assert.deepEqual(plan.order, ['liwa-dates-store', 'dhafeer-fort', 'liwa-village']);
  assert.deepEqual(keys, [['local', 'openUntil'], ['daylight'], ['dinner', 'openUntil']]);
});

test('it warns when we have no timetable for the day, and when the train home is the next morning', () => {
  const run = { validFrom: '2026-12-10', validTo: '2027-01-03' };
  const trains = [
    { ...run, fromStation: 'abu-dhabi', toStation: 'liwa', departs: '14:10', arrives: '15:30' },
    { ...run, fromStation: 'liwa', toStation: 'abu-dhabi', departs: '09:40', arrives: '11:00' },
  ];
  const day = { station: 'liwa', date: '2026-12-20', arrive: 930, depart: 1160 };
  assert.deepEqual(p.tripWarnings(day, trains), []);
  const friday = { ...day, date: '2026-12-25', arrive: 560, depart: 1280 };
  assert.deepEqual(p.tripWarnings(friday, trains), ['fridayPrayer']);
  assert.deepEqual(p.tripWarnings({ ...friday, arrive: 930 }, trains), []); // in after the prayer
  assert.deepEqual(p.tripWarnings({ ...friday, date: '2026-12-26' }, trains), []);
  assert.deepEqual(p.tripWarnings({ ...day, date: '2027-01-04' }, trains), ['noTimetableDay']);
  const later = trains.map(x => ({ ...x, validTo: '2027-03-31' })); // Ramadan is expected from 8 February to 9 March 2027
  assert.deepEqual(['2027-02-07', '2027-02-08', '2027-03-09', '2027-03-10'].map(date => p.tripWarnings({ ...day, date }, later).includes('ramadan')), [false, true, true, false]);
  assert.deepEqual(p.tripWarnings({ ...day, depart: 1440 + 580 }, trains), ['overnight']);
  assert.deepEqual(p.tripWarnings({ ...day, depart: 1440 + 55 }, trains), []); // the 00:55 is still the same night
});

test('on festival Mondays the morning train is 07:35 to 08:55, and on other days 08:00 to 09:20', () => {
  const MON = '2026-12-14', SUN = '2026-12-13';
  assert.deepEqual(p.timetable(data.trains, 'liwa', MON).arrive.slice(0, 1), [toMinutes('08:55')]);
  assert.deepEqual(p.timetable(data.trains, 'liwa', SUN).arrive.slice(0, 1), [toMinutes('09:20')]);
  assert.equal(p.timetable(data.trains, 'liwa', MON).arrive.includes(toMinutes('09:20')), false);
  assert.equal(p.runsOn({ weekdays: ['mon'] }, MON), true);
  assert.equal(p.runsOn({ weekdays: ['mon'] }, SUN), false);
  assert.equal(p.runsOn({ weekdays: ['mon'], validTo: '2026-12-10' }, MON), false, 'the dates still count');
  assert.equal(p.runsOn({}, MON), true, 'no weekdays means every day');
});

test('after the festival its food street is no longer offered', () => {
  const walk = JSON.parse(readFileSync(new URL('../data/places.json', import.meta.url))).places.find(x => x.id === 'liwa-walk');
  assert.equal(p.runsOn(walk, '2027-01-03'), true);
  assert.equal(p.runsOn(walk, '2027-01-04'), false);
});
