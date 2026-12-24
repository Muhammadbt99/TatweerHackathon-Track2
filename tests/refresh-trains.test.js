import { test } from 'node:test';
import assert from 'node:assert/strict';
import { refresh } from '../scripts/refresh-trains.js';

const train = (id, departs, extra = {}) => ({ id, fromStation: 'abu-dhabi', toStation: 'liwa', departs, arrives: '09:20', validFrom: '2026-12-10', validTo: '2027-01-03', confidence: 'official', sourceIds: ['er-feed'], ...extra });
const week = (from, list) => Array.from({ length: 7 }, (_, i) => ({ date: `2026-12-${String(from + i).padStart(2, '0')}`, list }));
const feed = departs => ({ fromStation: 'abu-dhabi', departs, toStation: 'liwa', arrives: '09:20' });

test('a train still listed keeps its id and first date; a new one is added; a dropped one ends yesterday', () => {
  const out = refresh([train('a', '08:00'), train('b', '10:00')], week(14, [feed('08:00'), feed('12:00')]), '2026-12-14');
  const by = id => out.find(t => t.id === id);
  assert.equal(by('a').validFrom, '2026-12-10');
  assert.equal(by('a').weekdays.length, 7);
  assert.equal(by('b').validTo, '2026-12-13');
  const added = out.find(t => t.departs === '12:00');
  assert.equal(added.validFrom, '2026-12-14');
  assert.equal(added.validTo, '2026-12-20');
});

test('trains to Madinat Zayed and past trains are left alone', () => {
  const mz = train('mz', '14:10', { toStation: 'madinat-zayed', validTo: '2026-12-13' });
  const past = train('old', '14:25', { validFrom: '2026-11-30', validTo: '2026-12-09' });
  const out = refresh([mz, past, { ...mz, id: 'mz2', validTo: '2027-01-03' }], week(14, [feed('08:00')]), '2026-12-14');
  assert.deepEqual(out.find(t => t.id === 'mz'), mz);
  assert.deepEqual(out.find(t => t.id === 'old'), past);
  assert.equal(out.find(t => t.id === 'mz2').validTo, '2027-01-03');
});

test('in its last week a train keeps the days it has already run, and loses only the days the feed skips', () => {
  const daily = train('a', '08:00', { weekdays: ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] });
  const days = Array.from({ length: 28 }, (_, i) => ({ date: new Date(Date.UTC(2027, 0, 3 + i)).toISOString().slice(0, 10), list: i === 0 ? [feed('08:00')] : [] }));
  const [last] = refresh([daily], days, '2027-01-03');
  assert.equal(last.validTo, '2027-01-03');
  assert.ok(last.weekdays.includes('sat'), 'Saturday 26 December still has its train');
  const skips = week(14, [feed('08:00')]).map(d => (d.date === '2026-12-16' ? { ...d, list: [] } : d));
  assert.ok(!refresh([daily], skips, '2026-12-14')[0].weekdays.includes('wed'), 'the feed lists no train that Wednesday');
});
