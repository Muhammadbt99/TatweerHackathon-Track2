import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dayReasons, dayLook, liwaWeather } from '../js/busy.js';

const calendar = JSON.parse(readFileSync(new URL('../data/calendar.json', import.meta.url), 'utf8'));
const festival = { from: '2026-12-11', to: '2027-01-02' };
const keys = r => r.map(x => x.key);

test('a Saturday in the school break with the festival on: busier', () => {
  const r = dayReasons({ date: '2026-12-19', calendar, festival });
  assert.deepEqual(keys(r), ['weekend', 'school', 'festival']);
  assert.equal(dayLook(r), 'busier');
});

test('a plain workday before the festival: quieter', () => {
  const r = dayReasons({ date: '2026-12-08', calendar, festival });
  assert.deepEqual(keys(r), ['workday']);
  assert.equal(dayLook(r), 'quieter');
});

test('a weekday in the school break is not called a workday', () => {
  assert.deepEqual(keys(dayReasons({ date: '2026-12-15', calendar })), ['school']);
});

test('a holiday is named, and counts instead of the weekend', () => {
  const r = dayReasons({ date: '2027-01-01', calendar, festival });
  assert.equal(r[0].key, 'holiday');
  assert.equal(r[0].name.en, 'New Year’s Day');
});

test('the weather: rain and heat keep people away, a mild day brings them', () => {
  const on = weather => keys(dayReasons({ date: '2026-12-08', calendar, weather })).at(-1);
  assert.equal(on({ max: 25, rain: 4 }), 'rain');
  assert.equal(on({ max: 41, rain: 0 }), 'hot');
  assert.equal(on({ max: 23, rain: 0 }), 'mild');
  assert.equal(on({ max: 27, rain: 0 }), 'workday', 'warm, not mild: day trips fall off past about 21°C');
  assert.equal(on({ max: 34, rain: 0 }), 'workday', 'a warm day says nothing');
});

test('the weather is read from Open-Meteo, and any trouble leaves it out', async () => {
  const reply = body => async () => ({ ok: true, json: async () => body });
  const body = { daily: { time: ['2026-12-14', '2026-12-15'], temperature_2m_max: [27.6, 24.1], precipitation_sum: [0, 3.2] } };
  assert.deepEqual(await liwaWeather(calendar, reply(body)), { '2026-12-14': { max: 28, rain: 0 }, '2026-12-15': { max: 24, rain: 3.2 } });
  assert.deepEqual(await liwaWeather(calendar, reply({})), {});
  assert.deepEqual(await liwaWeather(calendar, async () => ({ ok: false })), {});
  assert.deepEqual(await liwaWeather(calendar, async () => { throw new Error('no signal'); }), {});
});

test('the night low and the wind come too, when the forecast has them', async () => {
  const reply = body => async () => ({ ok: true, json: async () => body });
  const body = { daily: { time: ['2026-12-14'], temperature_2m_max: [27.6], temperature_2m_min: [13.4], precipitation_sum: [0], wind_speed_10m_max: [31.6] } };
  assert.deepEqual(await liwaWeather(calendar, reply(body)), { '2026-12-14': { max: 28, rain: 0, min: 13, wind: 32 } });
});
