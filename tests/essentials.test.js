import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { essentialShape, nearStation, ESSENTIALS } from '../js/essentials.js';

const stations = [{ id: 'liwa', lat: 23.1265, lon: 53.8212 }, { id: 'madinat-zayed', lat: 23.662922, lon: 53.741563 }];
const node = (id, tags, lat = 23.13, lon = 53.82) => ({ type: 'node', id, lat, lon, tags });

test('the map\'s answer becomes our essentials: the kind, a name when there is one, the nearest station', () => {
  const out = essentialShape([
    node(1, { amenity: 'toilets' }),
    node(2, { amenity: 'place_of_worship', religion: 'muslim', name: 'مسجد الشيخ زايد' }, 23.66, 53.74),
    node(3, { amenity: 'place_of_worship' }), // not said to be a mosque: left out
    node(4, { amenity: 'bank', name: 'ADCB', 'name:ar': 'بنك أبوظبي التجاري' }),
    node(5, { amenity: 'clinic' }), node(6, { amenity: 'cafe', name: 'Not this' }), node(1, { amenity: 'toilets' }),
    { type: 'way', id: 7, center: { lat: 23.2, lon: 53.8 }, tags: { amenity: 'fuel', name: 'ADNOC' } },
  ], stations);
  assert.deepEqual(out.map(p => [p.id, p.kind, p.station]), [
    ['node/1', 'toilets', 'liwa'], ['node/2', 'mosque', 'madinat-zayed'], ['node/4', 'atm', 'liwa'], ['node/5', 'health', 'liwa'], ['way/7', 'fuel', 'liwa']]);
  assert.equal(out[0].name, undefined);
  assert.deepEqual(out[1].name, { ar: 'مسجد الشيخ زايد' });
  assert.deepEqual(out[2].name, { en: 'ADCB', ar: 'بنك أبوظبي التجاري' });
});

test('near a station: each kind the map has, in a set order, its nearest three first', () => {
  const list = [1, 5, 2, 9, 3].map((d, i) => ({ id: `t${i}`, kind: 'toilets', lat: 23.1265 + d / 111, lon: 53.8212, station: 'liwa' }))
    .concat({ id: 'f', kind: 'fuel', lat: 23.13, lon: 53.82, station: 'liwa' }, { id: 'm', kind: 'mosque', lat: 23.66, lon: 53.74, station: 'madinat-zayed' });
  const groups = nearStation(list, stations[0]);
  assert.deepEqual(groups.map(g => g.kind), ['toilets', 'fuel']);
  assert.deepEqual(groups[0].places.map(p => p.id), ['t0', 't2', 't4']);
  assert.ok(groups[0].places[0].km > 0.9 && groups[0].places[0].km < 1.1);
});

test('near a station means near: nothing past 15 km, and a kind with nothing near is left out', () => {
  const list = [{ id: 'near', kind: 'pharmacy', lat: 23.1265 + 3 / 111, lon: 53.8212, station: 'liwa' },
    { id: 'far', kind: 'toilets', lat: 23.1265 + 22 / 111, lon: 53.8212, station: 'liwa' }];
  const groups = nearStation(list, stations[0]);
  assert.deepEqual(groups.map(g => g.kind), ['pharmacy']);
});

test('data/essentials.json is in the shape the app reads, and every kind has its words', () => {
  const file = JSON.parse(readFileSync(new URL('../data/essentials.json', import.meta.url), 'utf8'));
  assert.deepEqual(file.sourceIds, ['osm']);
  assert.ok(file.places.length > 0);
  for (const p of file.places) {
    assert.ok(ESSENTIALS.includes(p.kind), p.id);
    assert.ok(['liwa', 'madinat-zayed'].includes(p.station), p.id);
    assert.equal(typeof p.lat, 'number');
  }
});

test("one place the map has three times, a few metres apart, is shown once, with its English and Arabic name", async () => {
	const { nearStation } = await import("../js/essentials.js");
	const station = { id: "liwa", lat: 23.12, lon: 53.77 };
	const list = [
		{ id: "a", kind: "health", name: { en: "Liwa Hospital" }, lat: 23.1474, lon: 53.80704, station: "liwa" },
		{ id: "b", kind: "health", name: { en: "SEHA - Liwa Hospital", ar: "صحه - مستشفى ليوا" }, lat: 23.14731, lon: 53.80748, station: "liwa" },
		{ id: "c", kind: "health", name: { en: "Liwa hospital", ar: "مستشفى ليوا" }, lat: 23.14711, lon: 53.80748, station: "liwa" },
		{ id: "d", kind: "health", lat: 23.2, lon: 53.8, station: "liwa" },
	];
	assert.equal(nearStation(list, station, 3, () => 9)[0].places[0].km, 9); // measured from wherever they start
	const [health] = nearStation(list, station);
	assert.equal(health.places.length, 2);
	assert.ok(health.places.some((p) => p.id === "b" || p.id === "c"));
});
