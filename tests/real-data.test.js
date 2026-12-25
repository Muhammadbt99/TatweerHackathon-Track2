// Checks our real data files with the real planner, so a typing mistake in the data is caught here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { shape } from '../js/data.js';
import { suggestPlan, comfyPlan, homeRuns, runsOn, driveMinutes, snapTrains, timetable, isFood, isLocalStop } from '../js/planner.js';
import { taxiEstimate, taxiOf } from '../js/rides.js';
import { startDay, statusAt, runLate } from '../js/live.js';
import { tidyTime, toMinutes, departAfter } from '../js/time.js';
import { RULES } from '../js/rules.js';

const read = name => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), 'utf8'));
const data = shape(...['stations', 'places', 'rides', 'drive-times'].map(read));
const byId = new Map(data.places.map(p => [p.id, p]));
const trip = (arrive, depart, extra = {}) => {
  const a = toMinutes(arrive);
  return { station: 'liwa', date: '2026-12-12', arrive: a, depart: departAfter(a, toMinutes(depart)), backBefore: 30, people: 4, ...extra };
};

test('every place has what the app needs', () => {
  for (const p of data.places) {
    assert.ok(p.id && p.name?.en && p.name?.ar && p.what?.en && p.what?.ar, p.id);
    assert.ok(p.minutes > 0, `${p.id} minutes`);
    assert.ok(['open', 'check', 'closed'].includes(p.status), `${p.id} status`);
    assert.ok(Array.isArray(p.sourceIds) && p.sourceIds.length, `${p.id} has a source`);
    if (p.whatsapp) assert.match(p.whatsapp, /^\+?\d{10,15}$/, `${p.id} WhatsApp`);
    for (const periods of Object.values(p.hours ?? {})) {
      for (const [from, to] of periods) assert.ok(tidyTime(from) && (tidyTime(to) || to === '24:00'), `${p.id} ${from}-${to}`);
    }
  }
});

test('every train has real times and a station we know', () => {
  for (const x of data.trains) assert.ok(tidyTime(x.departs) && tidyTime(x.arrives), x.id);
  assert.deepEqual(data.stations.filter(s => s.status === 'open').map(s => s.id).sort(), ['liwa', 'madinat-zayed']);
});

test('the timetable stops on 3 January 2027, and we do not pretend otherwise', () => {
  assert.ok(data.trains.some(x => runsOn(x, '2026-12-12')));
  assert.ok(!data.trains.some(x => runsOn(x, '2027-01-10')));
});

// The trips people can really make, short and long.
const trips = [['15:30', '19:20'], ['09:20', '19:20'], ['09:20', '21:20'], ['16:45', '21:20'], ['18:40', '21:20'], ['18:40', '00:55']];

for (const [a, b] of trips) {
  test(`a real trip, ${a} to ${b}: a plan that is open, local and back in time`, () => {
    const t = trip(a, b), plan = suggestPlan(t, data.plan);
    assert.ok(plan, 'there is a plan');
    const comfy = comfyPlan(t, plan.order, data.plan);
    assert.ok(comfy.ok);
    assert.ok(comfy.back <= t.depart - RULES.backBefore);
    assert.ok(comfy.leaveBy + driveMinutes(data.drives, plan.order.at(-1), 'liwa') <= t.depart - RULES.backBefore);
    assert.ok(plan.order.some(id => isLocalStop(byId.get(id))), 'visits a local business');
    assert.ok(taxiEstimate(t, comfy, data.rides, data.drives).high > 0);
  });
}

test('a long day has a meal, unhurried stops and is not mostly driving', () => {
  const t = trip('09:20', '19:20'), plan = suggestPlan(t, data.plan), comfy = comfyPlan(t, plan.order, data.plan);
  const food = comfy.stops.filter(s => isFood(byId.get(s.id))); // a cafe, or a hotel with a restaurant
  assert.ok(food.some(s => s.begin < 870 && s.leave > 720), 'lunch');
  const there = comfy.stops.reduce((sum, s) => sum + s.leave - s.begin, 0);
  assert.ok(there > comfy.driving * 1.5, `${there} min there, ${comfy.driving} min driving`);
  assert.ok(comfy.stops.every(s => s.leave - s.begin >= byId.get(s.id).minutes));
});

test('both stations have a taxi', () => {
  assert.ok(taxiOf(data.rides, 'liwa') && taxiOf(data.rides, 'madinat-zayed'));
});

test('late on a real day: press the button ten times and you still get back', () => {
  const t = trip('15:30', '19:20');
  let day = startDay(t, suggestPlan(t, data.plan).order, data.plan);
  for (let i = 0; i < 10; i++) day = runLate(day, t.arrive + 20, data.plan).day;
  // after that many delays no place fits any more, so the app keeps you at the station
  assert.deepEqual(day.stops, []);
  assert.equal(statusAt(day, t.arrive + 40).phase, 'stay');
  for (let presses = 0, d = startDay(t, suggestPlan(t, data.plan).order, data.plan); presses < 4; presses++) {
    d = runLate(d, t.arrive + 20, data.plan).day;
    const home = driveMinutes(data.drives, d.stops.at(-1).id, 'liwa');
    assert.ok(d.leaveBy + home <= t.depart - RULES.backBefore);
  }
});

// The bug on Monday 14 Dec: a trip kept from a Saturday still said 09:20, a train that runs only some days.
test('a train time that does not run that day snaps to the nearest real train', () => {
  const monday = '2026-12-14';
  const { arrive, home } = timetable(data.trains, 'liwa', monday);
  assert.ok(!arrive.includes(toMinutes('09:20')), 'the 09:20 does not reach Liwa on a Monday');
  const snapped = snapTrains({ station: 'liwa', date: monday, arrive: '09:20', depart: '19:20' }, data.trains);
  assert.ok(arrive.includes(toMinutes(snapped.arrive)), `${snapped.arrive} runs on Monday`);
  assert.equal(snapped.arrive, '08:55');
  const back = toMinutes(snapped.depart) < 240 ? toMinutes(snapped.depart) + 1440 : toMinutes(snapped.depart);
  assert.ok(home.includes(back), `${snapped.depart} goes home on Monday`);
  assert.ok(back - toMinutes(snapped.arrive) >= 60);
  // times that run are kept, empty stays empty (the visitor picks), and a day with no trains keeps yours
  assert.deepEqual(snapTrains({ station: 'liwa', date: monday, arrive: snapped.arrive, depart: snapped.depart }, data.trains), snapped);
  assert.deepEqual(snapTrains({ station: 'liwa', date: monday, arrive: '', depart: '' }, data.trains), { arrive: '', depart: '' });
  assert.deepEqual(snapTrains({ station: 'liwa', date: '2027-06-01', arrive: '09:20', depart: '19:20' }, data.trains), { arrive: '09:20', depart: '19:20' });
  // a night's stay keeps its morning train home, but only if that train runs the next day
  const night = { station: 'liwa', date: '2026-12-26', arrive: '18:40', depart: '09:40' };
  assert.deepEqual(snapTrains(night, data.trains), { arrive: '18:40', depart: '09:40' });
  assert.equal(homeRuns(data.trains, night, toMinutes('18:40'), '09:40'), true);
  assert.equal(homeRuns(data.trains, { ...night, date: '2027-01-03' }, toMinutes('18:40'), '09:40'), false);
  // another station: its own trains
  const moved = snapTrains({ station: 'liwa', date: '2026-12-26', arrive: '15:02', depart: '19:46' }, data.trains);
  assert.deepEqual(moved, { arrive: '15:30', depart: '19:20' });
});
