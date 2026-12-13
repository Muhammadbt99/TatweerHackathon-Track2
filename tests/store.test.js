// Saved values of the wrong shape must be dropped when they are read, never crash the app.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { startDay, markLeft } from '../js/live.js';
import { makeVisit, newId } from '../js/visits.js';
import { data, trip } from './fixtures/data.js';

// A pretend browser: localStorage, sessionStorage and <html>, set up before store.js is loaded.
const stored = new Map();
globalThis.localStorage = { getItem: k => stored.get(k) ?? null, setItem: (k, v) => stored.set(k, String(v)) };
const session = { triedAgain: '1', removeItem(k) { delete this[k]; } };
globalThis.sessionStorage = session;
globalThis.document = { documentElement: { dataset: {} } };
const { load, save, started } = await import('../js/store.js');

const plant = (key, text) => stored.set(`liwa.${key}`, text);
// (An empty list is a fine order, and any text is a fine planFor or screen; the app checks their meaning itself.)
const ALLOWED = { order: ['array'], planFor: ['string'], screen: ['string'] };
const BAD = { number: '5', string: '"str"', array: '[]', 'array-junk': '[1,"nope",null,{}]', true: 'true', 'bad-json': '{bad' };

// Real values, made by the app's own code, so an over-strict check cannot wipe a real trip.
const realDay = startDay(trip(), ['farm', 'cafe'], data());
const visit = makeVisit({ id: newId(), place: 'cafe', trip: trip(), begin: 665, demo: false });
const REAL = {
  form: { station: 'liwa', date: '2026-12-14', arrive: '10:20', depart: '13:50', people: 2, backBefore: 30 },
  order: ['farm', 'cafe'],
  planFor: '["liwa","2026-12-14",620,830]',
  screen: 'day',
  day: realDay,
  sent: { cafe: { id: visit.id, visit }, farm: { id: visit.id, visit, came: true } },
  lang: 'ar',
  boardLang: 'en',
  joinLang: 'ar',
};

describe('real saved values come back unchanged', () => {
  for (const [key, value] of Object.entries(REAL)) {
    test(key, () => { save(key, value); assert.deepEqual(load(key), value); });
  }
  test('a day after "We left" and a skipped stop', () => {
    const later = markLeft(realDay, 690, data());
    save('day', later);
    assert.deepEqual(load('day'), later);
  });
});

describe('a value of the wrong shape is dropped', () => {
  for (const key of Object.keys(REAL)) {
    for (const [name, text] of Object.entries(BAD)) {
      if (ALLOWED[key]?.includes(name)) continue;
      test(`${key} as ${name}`, () => {
        plant(key, text);
        const got = load(key);
        assert.ok(got === null, `${key} = ${text} gave ${JSON.stringify(got)}`);
      });
    }
  }
  test('an empty or null value is just "nothing saved"', () => {
    for (const text of ['', 'null']) { plant('day', text); assert.equal(load('day'), null); }
  });
});

describe('the form keeps only its well-formed fields', () => {
  test('a junk object gives no fields, so the app uses its defaults', () => {
    plant('form', '{"x":{}}');
    assert.deepEqual(load('form'), {});
  });
  test('wrong types are dropped one by one', () => {
    plant('form', JSON.stringify({ station: 'liwa', arrive: 5, depart: null, people: '2', backBefore: 45 }));
    assert.deepEqual(load('form'), { station: 'liwa', backBefore: 45 });
  });
  test('an old form with only a station still loads', () => {
    plant('form', '{"station":"liwa"}');
    assert.deepEqual(load('form'), { station: 'liwa' });
  });
});

describe('a day that is nearly right is still dropped', () => {
  const broken = {
    'no trip': { ...realDay, trip: undefined },
    'trip with text times': { ...realDay, trip: { ...realDay.trip, arrive: '10:20' } },
    'stops not a list': { ...realDay, stops: {} },
    'a stop with no times': { ...realDay, stops: [{ id: 'farm' }] },
    'no leave-by time': { ...realDay, leaveBy: undefined },
  };
  for (const [name, value] of Object.entries(broken)) {
    test(name, () => { plant('day', JSON.stringify(value)); assert.equal(load('day'), null); });
  }
});

describe('sent keeps good entries and drops broken ones', () => {
  test('mixed entries', () => {
    plant('sent', JSON.stringify({ cafe: { id: visit.id, visit }, a: null, b: 5, c: { visit: 'x' }, d: { visit: {} }, e: { id: 'x' } }));
    assert.deepEqual(load('sent'), { cafe: { id: visit.id, visit }, e: { id: 'x' } });
  });
});

test('order must be a list of place ids', () => {
  plant('order', '["farm", 3]');
  assert.equal(load('order'), null);
});

test('a language other than en or ar is dropped', () => {
  for (const key of ['lang', 'boardLang', 'joinLang']) { plant(key, '"fr"'); assert.equal(load(key), null); }
});

test('started() marks the page and allows one more reload later', () => {
  started();
  assert.equal(document.documentElement.dataset.started, '1');
  assert.equal(session.triedAgain, undefined);
});
