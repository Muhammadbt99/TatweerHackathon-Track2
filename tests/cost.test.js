import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dayCost } from '../js/cost.js';

const fares = JSON.parse(readFileSync(new URL('../data/fares.json', import.meta.url), 'utf8'));
const data = (taxi = null) => ({ fares, rides: [], drives: { km: {} }, taxi });

test('the cost of the day: the train there and back for each person, plus festival tickets; no taxi price, no guess', () => {
  const plan = { ok: true, stops: [{ id: 'liwa-village' }, { id: 'liwa-dates-store' }] };
  const c = dayCost({ station: 'liwa', people: 3 }, plan, data());
  assert.equal(c.fare, 59);
  assert.equal(c.train, 59 * 2 * 3);
  assert.equal(c.entry, 25 * 3);
  assert.equal(c.taxi, null);
  assert.deepEqual([c.low, c.high], [354 + 75, 354 + 75]);
});

test('Madinat Zayed has its own fare; a station or plan we cannot price gives nothing', () => {
  assert.equal(dayCost({ station: 'madinat-zayed', people: 1 }, { ok: true, stops: [] }, data()).train, 98);
  assert.equal(dayCost({ station: 'abu-dhabi', people: 1 }, { ok: true, stops: [] }, data()), null);
  assert.equal(dayCost({ station: 'liwa', people: 1 }, { ok: false, stops: [] }, data()), null);
});

test('data/fares.json: the fares the two sources agree on', () => {
  assert.deepEqual(fares.fromAbuDhabi.liwa, { comfort: 59, premium: 149 });
  assert.deepEqual(fares.sourceIds, ['dubicars-fares', 'dfl-fares']);
});
