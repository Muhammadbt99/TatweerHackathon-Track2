// Plans every train pair of every day in the timetable, with the real data, and looks for a broken promise.
// It checks our own planner. It says nothing about how many people come.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { shape } from '../js/data.js';
import { addDays } from '../js/time.js';
import * as p from '../js/planner.js';

const read = name => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), 'utf8'));
const data = shape(...['stations', 'places', 'rides', 'drive-times'].map(read));
const byId = new Map(data.places.map(x => [x.id, x]));
const days = [];
for (let date = '2026-12-10'; date <= '2027-01-03'; date = addDays(date, 1)) {
  for (const station of ['liwa', 'madinat-zayed']) for (const pair of p.trainPairs(data.trains, station, date)) {
    const trip = { station, date, arrive: pair.arrive, depart: pair.depart, backBefore: 30, people: 2 };
    days.push({ trip, plan: p.suggestPlan(trip, data.plan), name: `${date} ${station} ${pair.arrive}-${pair.depart}` });
  }
}

test('every day of the season: back in time, nothing closed, no dunes in the dark', () => {
  assert.ok(days.length > 100);
  for (const { trip, plan, name } of days) {
    assert.ok(plan, `${name}: a plan`);
    assert.ok(plan.back <= p.mustBeBack(trip), `${name}: back in time`);
    assert.deepEqual(p.inTheDark(plan, byId, trip.date), [], `${name}: daylight`);
    for (const s of plan.stops) {
      const place = byId.get(s.id);
      if (place.hours) assert.equal(p.visitStart(place, trip.date, s.begin, s.leave - s.begin, 0), s.begin, `${name}: ${s.id} is open`);
    }
  }
});

test('the planner shares visitors: a local place in every plan, and never the same one in all of them', () => {
  const liwa = days.filter(d => d.trip.station === 'liwa');
  for (const { plan, name } of liwa) assert.ok(plan.order.some(id => p.isLocalStop(byId.get(id))), name);
  const times = id => liwa.filter(d => d.plan.order.includes(id)).length;
  for (const place of data.places.filter(p.isLocalStop)) assert.ok(times(place.id) < liwa.length * 0.9, `${place.id}: ${times(place.id)} of ${liwa.length}`);
  assert.ok(times('sables-cafe-liwa') > 0, 'a cafe that asked to be listed gets its turn');
});

test('the same trip always gets the same plan', () => {
  for (const { trip, plan } of days.slice(0, 12)) assert.deepEqual(p.suggestPlan(trip, { ...data.plan }).order, plan.order);
});
