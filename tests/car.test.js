// People who drive: the same message to the cafe, read as "by car" and never as a train.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { byCar, readyKey, isVisit, makeCarVisit, trainArrived, trainsToday } from '../js/visits.js';

const car = (at, people = 4, extra = {}) => ({ ...makeCarVisit({ id: 'a'.repeat(32), place: 'palm-cafe', date: '2026-12-26', at, people, demo: false }), ...extra });
const train = { id: 'b'.repeat(32), place: 'palm-cafe', date: '2026-12-26', people: 3, expected: 955, trainIn: 930, trainHome: 1160, demo: false };

test('a car visit is a good visit, and is told apart from a train', () => {
  assert.ok(isVisit(car(960)));
  assert.equal(byCar(car(960)), true);
  assert.equal(byCar(train), false);
  assert.equal(byCar({ ...train, trainHome: train.trainIn }), false); // its time is not the train's
});

test('the cafe can mark them from 20 minutes before', () => {
  assert.deepEqual([939, 940, 1000].map(m => trainArrived(car(960), m)), [false, true, true]);
});

test('cars have rows of their own, in order of time, even at the same minute as a train', () => {
  const rows = trainsToday([car(930, 5), train, car(1000, 2)], { date: '2026-12-26', minutes: 900 }, { arrivals: [930, 1120], reach: 25 });
  assert.deepEqual(rows.map(r => [r.train, r.car, r.people]), [[930, false, 3], [930, true, 5], [1000, true, 2], [1120, false, 0]]);
  assert.equal(rows.find(r => r.state === 'next').car, false);
});

test('the answer to a train is not the answer to a car at the same minute', () => {
  assert.equal(readyKey(train), 930);
  assert.equal(readyKey(car(930)), 930 + 1440);
  assert.equal(readyKey(car(1470)), 30 + 1440); // 00:30
  assert.ok(isVisit(car(1470)) && isVisit(car(1665)));
});
