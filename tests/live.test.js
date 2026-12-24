import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isDayOf, lastCallWhy, startDay, statusAt, markLeft, itsShut, runLate, nextTrain, shutPlace } from '../js/live.js';
import { dubaiMinutes } from '../js/time.js';
import { data, trip, everyDay } from './fixtures/data.js';

// farm: there 647, leave 677. cafe: there 683, leave 713. Leave by 782. Train 830.
const day = (extra = {}) => ({ ...startDay(trip(), ['farm', 'cafe'], data()), ...extra });
const phase = (d, now) => statusAt(d, now).phase;

test('the day starts from the plan', () => {
  const d = day();
  assert.deepEqual(d.stops.map(s => s.leave), [677, 713]);
  assert.equal(d.leaveBy, 782);
  assert.equal(d.leaveStation, 635);
});

test('before the train arrives we count to the arrival', () => {
  assert.deepEqual([phase(day(), 600), statusAt(day(), 600).target], ['before', 620]);
});

test('the words change as the time to leave gets close', () => {
  const d = day();
  assert.equal(phase(d, 650), 'plenty');
  assert.equal(phase(d, 665), 'ready');
  assert.equal(phase(d, 677), 'leave');
  assert.equal(statusAt(d, 650).target, 677);
  assert.equal(statusAt(d, 650).to, 'cafe');
});

test('on the road it already counts to the next leave time', () => {
  const s = statusAt(day({ left: 1 }), 640);
  assert.ok(s.riding);
  assert.deepEqual([s.from, s.target], ['farm', 677]);
});

test('if you forget to press the button it moves on by itself', () => {
  assert.equal(statusAt(day(), 690).from, 'cafe');
  assert.equal(statusAt(day(), 690).target, 782);
});

test('the last leg never moves on by itself', () => {
  const d = day();
  assert.equal(phase(d, 760), 'plenty');
  assert.equal(phase(d, 775), 'ready');
  assert.equal(phase(d, 783), 'leave');
  assert.equal(phase(d, 792), 'miss');
  assert.equal(phase(d, 829), 'miss');
  assert.equal(phase(d, 830), 'gone');
});

test('a phone that slept for an hour is right when it wakes', () => {
  const d = day();
  assert.deepEqual(statusAt(d, 705), statusAt(JSON.parse(JSON.stringify(d)), 705));
  assert.equal(phase(d, 705), 'plenty');
  assert.equal(phase(d, 785), 'leave');
});

test('"we’ve left" early gives the time back', () => {
  const d = markLeft(day(), 660, data());
  assert.equal(d.left, 2);
  assert.deepEqual([d.stops[1].arrive, d.stops[1].leave], [666, 696]);
});

test('"we’ve left" for the train counts down to the train', () => {
  const d = markLeft(day(), 780, data());
  assert.deepEqual([phase(d, 781), statusAt(d, 781).target], ['returning', 830]);
});

test('"not yet" undoes a mistaken "we’ve left" and the warnings come back', () => {
  const d = markLeft(day(), 750, data());
  assert.equal(phase(d, 783), 'returning');
  assert.equal(phase({ ...d, left: d.stops.length }, 783), 'leave');
});

test('leaving far too late for the train is not called fine', () => {
  const d = markLeft(day(), 815, data());
  assert.equal(phase(d, 816), 'miss');
});

test('15 minutes late moves the rest of the day', () => {
  const got = runLate(day(), 650, data());
  assert.ok(got.moved);
  assert.equal(got.day.stops[0].leave, 692);
  assert.equal(got.day.stops[1].arrive, 698);
  assert.deepEqual(got.dropped, []);
});

test('late again and again drops a place, but never breaks the safe margin', () => {
  let d = day(), dropped = [];
  for (let i = 0; i < 5; i++) {
    const got = runLate(d, 650, data());
    d = got.day;
    dropped.push(...got.dropped);
    assert.ok(d.leaveBy + 18 <= 800 || d.stops.length === 1);
  }
  assert.deepEqual(dropped, ['cafe']);
  assert.equal(d.stops.length, 1);
  assert.equal(d.leaveBy, 830 - 30 - 12);
  assert.ok(d.stops[0].leave <= d.leaveBy);
});

test('running late can never move the time to leave for the train', () => {
  const got = runLate(day(), 770, data());
  assert.equal(got.moved, false);
  assert.equal(got.day.leaveBy, 782);
});

test('late while still on the way there', () => {
  const got = runLate(day({ left: 1 }), 640, data());
  assert.deepEqual([got.day.stops[0].arrive, got.day.stops[0].leave], [662, 692]);
});

test('a late train pushes the whole day', () => {
  const got = runLate(day(), 610, data());
  assert.equal(got.day.leaveStation, 650);
  assert.equal(got.day.stops[0].arrive, 662);
});

test('it works across midnight', () => {
  const late = data();
  late.places[0].hours = everyDay([['08:00', '02:00']]); // open past midnight, so it is the train that decides
  const d = startDay(trip({ arrive: 1120, depart: 1495 }), ['farm'], late);
  const oneMinutePast = Date.UTC(2026, 11, 12, 20, 1); // 00:01 on the 13th in the UAE
  assert.equal(dubaiMinutes(oneMinutePast, '2026-12-12'), 1441);
  assert.deepEqual([phase(d, 1437), phase(d, 1441), phase(d, 1454)], ['plenty', 'ready', 'leave']);
  assert.equal(d.leaveBy, 1495 - 30 - 12);
});

test('the next train home, only from a timetable that covers the date', () => {
  const trains = [
    { id: 'a', fromStation: 'st', departs: '19:20', validFrom: '2026-12-10', validTo: '2027-01-03' },
    { id: 'b', fromStation: 'st', departs: '00:55', validFrom: '2026-12-11', validTo: '2027-01-03' },
    { id: 'c', fromStation: 'other', departs: '15:00' },
  ];
  assert.equal(nextTrain(trains, 'st', '2026-12-12', 830).id, 'a');
  assert.equal(nextTrain(trains, 'st', '2026-12-12', 1200).at, 1495);
  assert.equal(nextTrain(trains, 'st', '2027-02-01', 830), null);
});

test('"Now" does not keep you at the last place after dark, but the train still decides "you may miss it"', () => {
  // found in testing: "Leave Tal Moreeb dune at 19:58", two hours after sunset
  const d = startDay(trip({ arrive: 900, depart: 1260 }), ['fort'], data()); // 15:00 to 21:00
  assert.equal(d.leaveBy, 1260 - 30 - 6);
  assert.equal(statusAt(d, 1000).target, 1060, 'leave the fort at 17:40, when it gets dark');
  assert.equal(phase(d, 1070), 'leave');
  assert.equal(phase(d, d.leaveBy + 10), 'miss');
});

test('a started day is still this trip after running late, but not with other places, people or trains', () => {
  const d = day(), order = ['farm', 'cafe'];
  assert.ok(isDayOf(d, trip(), order));
  const late = runLate(d, 660, data(), 100).day; // a place was dropped, and it still is the same day
  assert.ok(late.skipped.length > 0);
  assert.ok(isDayOf(late, trip(), order));
  assert.ok(!isDayOf(d, trip(), ['farm']));
  assert.ok(!isDayOf(d, trip({ people: 9 }), order));
  assert.ok(!isDayOf(d, trip({ depart: 900 }), order));
  assert.ok(!isDayOf(d, trip({ backBefore: 40 }), order), 'asked to be back sooner: the times on Now would be the old ones');
  assert.ok(!isDayOf(null, trip(), order));
});

test('why you leave before the train needs you to: it closes, it gets dark, or not at all', () => {
  const d = day(), kinds = kind => ({ places: [{ id: 'cafe', kind }] });
  assert.equal(lastCallWhy({ ...d, lastCall: d.leaveBy }, kinds('cafe')), null);
  assert.equal(lastCallWhy({ ...d, lastCall: d.leaveBy - 20 }, kinds('cafe')), 'closes');
  assert.equal(lastCallWhy({ ...d, lastCall: d.leaveBy - 20 }, kinds('dunes')), 'dark');
  assert.equal(lastCallWhy({ ...d, stops: [] }, kinds('dunes')), null);
});

test("it's shut: another place from that door, the train time kept, and one shut place never comes back", async () => {
  const { readFileSync } = await import('node:fs');
  const read = name => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), 'utf8'));
  const { places } = read('places'), { trains } = read('stations'), real = { places, drives: read('drive-times') };
  assert.ok(trains.length);
  const byId = new Map(places.map(p => [p.id, p])), t0 = { station: 'liwa', date: '2026-12-26', arrive: 930, depart: 1280, people: 2 };
  const start = startDay(t0, ['liwa-dates-store', 'almaha-cafe'].filter(id => byId.has(id)), real);
  assert.equal(start.stops.length, 2);
  assert.equal(shutPlace(start, 900), null, 'not before the train is in');
  const cafe = start.stops[1], at = cafe.arrive + 2;
  const got = itsShut(start, at, real);
  assert.equal(got.shut, 'almaha-cafe');
  assert.ok(['cafe', 'restaurant'].includes(byId.get(got.instead).kind), got.instead);
  assert.ok(got.day.back <= t0.depart - 30, 'back in time for the train');
  const s = statusAt(got.day, at);
  assert.deepEqual([s.from, s.riding, s.phase], [got.instead, true, 'plenty']);
  assert.ok(!got.day.stops.some(x => x.id === 'almaha-cafe'));
  assert.ok(isDayOf(got.day, t0, ['liwa-dates-store', got.instead]));
  const again = itsShut(got.day, at + got.drive + 1, real); // the second one is shut too
  assert.ok(![got.instead, 'almaha-cafe', 'liwa-dates-store'].includes(again.instead));
  assert.ok(again.day.back <= t0.depart - 30);
  // the first place shut: the later one stays
  const first = itsShut(start, start.stops[0].arrive + 1, real);
  assert.ok(first.day.stops.some(x => x.id === 'almaha-cafe'));
  assert.equal(statusAt(first.day, start.stops[0].arrive + 1).from, first.day.stops[0].id);
  // no time for anything else: straight to the train
  const none = itsShut(start, start.leaveBy - 5, real);
  assert.deepEqual([none.instead, none.day.stops.length, statusAt(none.day, start.leaveBy - 5).phase], [null, 1, 'returning']);
  // and when it was the only place in the day: still a drive from the station, so never "Stay close"
  const only = { ...none.day, stops: [], left: 1 };
  assert.equal(statusAt(only, start.leaveBy - 5).phase, 'returning');
  assert.equal(statusAt({ ...only, back: only.trip.depart }, start.leaveBy + 20).phase, 'miss');
});
