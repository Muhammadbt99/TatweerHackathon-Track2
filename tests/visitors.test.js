import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dayShare, dayVisitors, perTrain, seeded, weekdayShare } from '../js/visitors.js';

const read = f => JSON.parse(readFileSync(new URL(`../data/${f}`, import.meta.url), 'utf8'));
const riders = read('riders.json'), { trains } = read('stations.json');
const at = (day, h) => day.hours.find(x => x.at === h * 60);

test('from the published numbers: 286 a train on average, so weekday trains about 60% full', () => {
  assert.equal(perTrain(riders), 286);
  assert.ok(Math.abs(weekdayShare(riders) - 0.6) < 0.01);
});

test('the same date always gives the same answer; another date differs a little', () => {
  const one = dayVisitors({ trains, date: '2026-12-15', riders });
  assert.deepEqual(dayVisitors({ trains, date: '2026-12-15', riders }), one);
  const other = dayVisitors({ trains, date: '2026-12-16', riders });
  assert.notEqual(other.about, one.about);
  assert.ok(Math.abs(other.about - one.about) < 400, 'a little, not a lot');
  assert.equal(seeded('a')(), seeded('a')());
});

test('a weekday in the festival: about 960 people off 4 trains, with a range, never above every seat', () => {
  const day = dayVisitors({ trains, date: '2026-12-15', riders });
  assert.equal(day.arrive.length, 4);
  assert.ok(day.about > 780 && day.about < 1120, `about ${day.about}`);
  assert.ok(day.low <= day.about && day.about <= day.high);
  assert.ok(day.high <= day.upTo);
});

test('a weekend or holiday: the trains sell out, so nearly every seat', () => {
  const day = dayVisitors({ trains, date: '2026-12-19', riders, peak: true });
  assert.ok(day.about > 1300 && day.about <= 1600, `about ${day.about}`);
  assert.ok(day.about > dayVisitors({ trains, date: '2026-12-19', riders }).about);
});

test('hour by hour: nobody before the first train or after the last train home, and people leave over the evening', () => {
  const day = dayVisitors({ trains, date: '2026-12-19', riders, peak: true });
  assert.equal(at(day, 6).about, 0);
  assert.equal(at(day, 26).about, 0);
  assert.ok(at(day, 10).about > 0 && at(day, 10).about <= 400, 'only the morning train is here');
  assert.ok(day.busiest.about > at(day, 22).about, 'some have gone home by 22:00');
  assert.ok(day.hours.every(h => h.low <= h.about && h.about <= h.high));
});

test('a day with no trains: nobody', () => {
  const day = dayVisitors({ trains, date: '2026-06-01', riders });
  assert.equal(day.about, 0);
  assert.equal(day.busiest.about, 0);
});

test('the day\'s load: a workday, the school break, a holiday, the weather and yesterday\'s rain all move it', () => {
  const share = (keys, weather, before) => dayShare(Object.assign(keys.map(key => ({ key })), { weather, before }), riders);
  const workday = share(['workday']);
  assert.ok(Math.abs(workday - weekdayShare(riders)) < 1e-9);
  assert.ok(Math.abs(share(['school']) - workday * 1.25) < 1e-9, '25% more in the school break');
  assert.equal(share(['holiday']), 1, 'a public holiday is like a weekend');
  assert.equal(share(['workday'], { max: 21, rain: 0 }), workday, '21°C is the best day out');
  assert.ok(share(['workday'], { max: 30, rain: 0 }) < share(['workday'], { max: 24, rain: 0 }), 'the hotter, the fewer');
  assert.ok(share(['workday'], { max: 21, rain: 6 }) < workday, 'rain keeps people home');
  assert.ok(share(['workday'], { max: 21, rain: 0 }, { max: 21, rain: 6 }) > workday, 'and some come the next day');
  assert.ok(share(['weekend'], { max: 21, rain: 8 }) < 1);
});

test('every date has its own swing, so two weeks of weekdays never look alike', () => {
  const days = Array.from({ length: 14 }, (_, i) => `2026-12-${String(14 + i).padStart(2, '0')}`);
  const counts = days.map(date => dayVisitors({ trains, date, riders }).about);
  assert.ok(new Set(counts).size >= 12, 'nearly all different');
  assert.ok(Math.max(...counts) - Math.min(...counts) > 100, 'clear highs and lows');
});

test('a Friday afternoon: government staff are off from noon, so more come than on a weekday', () => {
  const share = keys => dayShare(keys.map(key => ({ key })), riders);
  assert.ok(share(['workday', 'halfday']) > share(['workday']));
  assert.ok(share(['workday', 'halfday']) < 1);
});

test('through the day: people arrive and leave over time, not all at once, and heat moves them later', () => {
  const day = dayVisitors({ trains, date: '2026-12-19', riders, peak: true });
  const steps = day.hours.map((h, i) => (i ? h.about - day.hours[i - 1].about : 0));
  assert.ok(Math.max(...steps.map(Math.abs)) < 350, 'no train-sized jumps');
  const cool = dayVisitors({ trains, date: '2026-12-16', riders, heat: 21 });
  const hot = dayVisitors({ trains, date: '2026-12-16', riders, heat: 33 });
  assert.ok(hot.byTrain[0].about < cool.byTrain[0].about, 'fewer on the morning train');
  assert.ok(Math.abs(hot.about - cool.about) < 60, 'about the same people in all');
});

test('a business page and business.html get the same estimate for a day (js/expect.js)', async () => {
  const { expectDay } = await import('../js/expect.js');
  const { shape } = await import('../js/data.js');
  const { readFileSync } = await import('node:fs');
  const read = name => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), 'utf8'));
  const data = shape(read('stations'), read('places'), read('rides'), read('drive-times'));
  const day = expectDay({ data, riders: read('riders'), calendar: read('calendar'), date: '2026-12-19' });
  assert.ok(day.visitors.about > 0 && day.visitors.low <= day.visitors.about && day.visitors.about <= day.visitors.high);
  assert.equal(day.visitors.byTrain.length, day.visitors.arrive.length);
  assert.deepEqual(expectDay({ data, riders: read('riders'), calendar: read('calendar'), date: '2026-12-19' }).visitors, day.visitors, 'the same each time');
});

test("an estimate is shown in round numbers, and its range opens outwards", async () => {
	const { roughly } = await import("../js/visitors.js");
	assert.deepEqual([roughly(1159), roughly(1011, "floor"), roughly(1189, "ceil"), roughly(287), roughly(47), roughly(7)], [1150, 1000, 1200, 290, 45, 7]);
});
