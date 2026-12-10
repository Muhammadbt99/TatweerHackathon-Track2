import { test } from 'node:test';
import assert from 'node:assert/strict';
import { carsFor, driveEstimate, taxiEstimate } from '../js/rides.js';
import { timePlan } from '../js/planner.js';
import { data, trip } from './fixtures/data.js';

const rides = [{ id: 'taxi', kind: 'taxi', seats: 4, stations: ['st'],
  price: { flagfallDay: 5, flagfallNight: 6, perKm: 2, minimum: 12, bookingFeeDay: 4, bookingFeeNight: 5, dayFrom: '06:00', dayTo: '22:00' } }];
const km = { 'st|farm': 10 };
const plan = (t = trip()) => timePlan(t, ['farm'], data());

test('five people need two cars', () => {
  assert.deepEqual([carsFor(1, 4), carsFor(4, 4), carsFor(5, 4), carsFor(9, 4)], [1, 1, 2, 3]);
});

test('the estimate is a range that adds every drive and every car', () => {
  // each way 5 + 10×2 + 4 booking = 29, so 58 → 60
  assert.deepEqual(taxiEstimate(trip(), plan(), rides, km), { cars: 1, low: 40, high: 60 });
  assert.deepEqual(taxiEstimate(trip({ people: 5 }), plan(), rides, km), { cars: 2, low: 85, high: 120 });
});

test('a short drive still costs the minimum, and nights cost more', () => {
  assert.equal(taxiEstimate(trip(), plan(), rides, { 'st|farm': 1 }).high, 35); // (12 + 4) × 2 = 32
  const night = trip({ arrive: 1320, depart: 1500 });
  assert.equal(taxiEstimate(night, { start: 1335, stops: [{ id: 'farm', leave: 1380 }] }, rides, km).high, 65);
});

test('the trip to Tal Moreeb comes out at Dh50 to 70, like the drivers said', () => {
  const real = [{ kind: 'taxi', seats: 4, stations: ['st'], price: { flagfallDay: 5, perKm: 1.82, minimum: 12, bookingFeeDay: 4 } }];
  assert.deepEqual(driveEstimate(trip(), real, { 'st|dune': 32.4 }, 'st', 'dune', 700), { low: 50, high: 70 });
  assert.equal(driveEstimate(trip(), real, {}, 'st', 'dune', 700), null);
});

test('no distance or no price means no estimate, never a guess', () => {
  assert.equal(taxiEstimate(trip(), plan(), rides, {}), null);
  assert.equal(taxiEstimate(trip(), plan(), [], km), null);
});
