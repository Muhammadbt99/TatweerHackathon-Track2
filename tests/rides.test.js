import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { carsFor, driveEstimate, driveTime, taxiEstimate } from '../js/rides.js';
import { timePlan } from '../js/planner.js';
import { data, trip } from './fixtures/data.js';

const rides = [{ id: 'taxi', kind: 'taxi', seats: 4, stations: ['st'],
  price: { flagfallDay: 5, flagfallNight: 6, perKm: 2, minimum: 12, bookingFeeDay: 4, bookingFeeNight: 5, dayFrom: '06:00', dayTo: '22:00' } }];
const km = { km: { 'st|farm': 10 } };
const plan = (t = trip()) => timePlan(t, ['farm'], data());

test('five people need two cars', () => {
  assert.deepEqual([carsFor(1, 4), carsFor(4, 4), carsFor(5, 4), carsFor(9, 4)], [1, 1, 2, 3]);
});

test('the estimate is a range that adds every drive and every car', () => {
  // each way the meter says 5 + 10×2 = 25, so 50, a tenth less is 45; with booking 58 → 60
  assert.deepEqual(taxiEstimate(trip(), plan(), rides, km), { cars: 1, low: 45, high: 60 });
  assert.deepEqual(taxiEstimate(trip({ people: 5 }), plan(), rides, km), { cars: 2, low: 90, high: 120 });
});

test('a short drive still costs the minimum, and nights cost more', () => {
  assert.equal(taxiEstimate(trip(), plan(), rides, { km: { 'st|farm': 1 } }).high, 35); // (12 + 4) × 2 = 32
  const night = trip({ arrive: 1320, depart: 1500 });
  assert.equal(taxiEstimate(night, { start: 1335, stops: [{ id: 'farm', leave: 1380 }] }, rides, km).high, 65);
});

test('the trip to Tal Moreeb: from the Dh50 drivers quoted, up to booking and slow traffic', () => {
  const read = name => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), 'utf8'));
  const drives = read('drive-times'), real = read('rides').rides, go = at => driveEstimate({ station: 'liwa' }, real, drives, 'liwa', 'tal-moreeb', at);
  assert.deepEqual(driveTime(drives, 'liwa', 'tal-moreeb'), { clear: 32, slow: 40 }); // newspapers and guides say 30 to 40
  assert.deepEqual(go(960), { low: 50, high: 65 }); // meter 55.05, booking 4, eight slow minutes 4
  assert.ok(go(1400).high >= go(960).high, 'a night is never cheaper');
  assert.equal(driveEstimate(trip(), rides, { km: {} }, 'st', 'dune', 700), null);
});

test('no distance or no price means no estimate, never a guess', () => {
  assert.equal(taxiEstimate(trip(), plan(), rides, {}), null);
  assert.equal(taxiEstimate(trip(), plan(), [], km), null);
});

test('no price goes under the published minimum', () => {
  const one = driveEstimate(trip(), rides, { km: { 'a|b': 0.4 }, minutes: { 'a|b': 2 }, safetyFactor: 1.25 }, 'a', 'b', 700);
  assert.equal(one.low, 12);
});
