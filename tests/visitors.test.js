import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dayVisitors, perTrain } from '../js/visitors.js';

const read = f => JSON.parse(readFileSync(new URL(`../data/${f}`, import.meta.url), 'utf8'));
const riders = read('riders.json'), { trains } = read('stations.json');

test('about 286 people a train: 120,000 tickets in 30 days, on 14 trains a day', () => {
  assert.equal(perTrain(riders), 286);
});

test('a Saturday in the festival: four trains in, so about 1,144 people and up to 1,600', () => {
  const day = dayVisitors({ trains, date: '2026-12-19', riders });
  assert.equal(day.arrive.length, 4);
  assert.equal(day.about, 4 * 286);
  assert.equal(day.upTo, 4 * 400);
});

test('hour by hour: nobody before the first train, the most in the evening, never below zero', () => {
  const day = dayVisitors({ trains, date: '2026-12-19', riders });
  assert.equal(day.hours[0].about, 0, 'at 06:00 no train has come');
  assert.ok(day.hours.every(h => h.about >= 0));
  assert.ok(day.busiest.about >= day.quietest.about);
  assert.ok(day.busiest.at > 9 * 60);
});

test('a day with no trains: nobody, and no busy hour', () => {
  const day = dayVisitors({ trains, date: '2026-06-01', riders });
  assert.equal(day.about, 0);
  assert.equal(day.busiest.about, 0);
});

test('the 09:40 train home takes nobody off the 09:20, and after the last train home nobody is left', () => {
  const day = dayVisitors({ trains, date: '2026-12-19', riders });
  const at = h => day.hours.find(x => x.at === h * 60).about;
  assert.equal(at(10), 286);
  assert.equal(at(26), 0);
});

test('a weekend or holiday counts every seat, since trains sell out then', () => {
  const day = dayVisitors({ trains, date: '2026-12-19', riders, peak: true });
  assert.equal(day.each, 400);
  assert.equal(day.about, 1600);
  assert.ok(day.about > dayVisitors({ trains, date: '2026-12-19', riders }).about);
});
