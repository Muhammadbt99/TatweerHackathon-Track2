import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { tripCode, readTripCode, tripOf, tripLink } from '../js/trips.js';
import { bring } from '../js/forecast.js';

const trip = { station: 'liwa', date: '2026-12-19', arrive: 560, depart: 1025, people: 2, backBefore: 30 };

describe('a trip link', () => {
	it('carries the trip and nothing else, and reads back the same', () => {
		const kept = tripOf(trip, ['tal-moreeb', 'liwa-dates-store']);
		assert.deepEqual(kept, { station: 'liwa', date: '2026-12-19', arrive: 560, depart: 1025, order: ['tal-moreeb', 'liwa-dates-store'] });
		const code = tripCode(kept);
		assert.match(code, /^[A-Za-z0-9_-]+$/, 'safe in a link');
		assert.deepEqual(readTripCode(code), kept);
	});

	it('keeps the extra minutes of someone who walks slowly, so everybody leaves at the same time', () => {
		const kept = tripOf({ ...trip, backBefore: 40 }, ['tal-moreeb']);
		assert.equal(kept.backBefore, 40);
		assert.deepEqual(readTripCode(tripCode(kept)), kept);
		for (const b of [10, 30, 500, '40', 40.5]) assert.equal(readTripCode(tripCode({ ...kept, backBefore: b })), null, String(b));
	});

	it('puts the trip after the #, which is never sent to a server', () => {
		const link = tripLink(tripOf(trip, []), 'https://track2.technebula.org/#day');
		assert.match(link, /^https:\/\/track2\.technebula\.org\/trip\.html#[A-Za-z0-9_-]+$/);
	});

	it('refuses anything that is not a trip we made', () => {
		const make = value => Buffer.from(JSON.stringify(value)).toString('base64url');
		for (const code of ['', 'nonsense', make({ s: 'liwa' }), make({ s: 'Liwa!', d: '2026-12-19', a: 560, p: 1025, o: [] }),
			make({ s: 'liwa', d: '19/12/2026', a: 560, p: 1025, o: [] }), make({ s: 'liwa', d: '2026-12-19', a: 1025, p: 560, o: [] }),
			make({ s: 'liwa', d: '2026-12-19', a: 560, p: 1025, o: ['<script>'] }), make({ s: 'liwa', d: '2026-12-19', a: 560, p: 1025, o: Array(13).fill('x') })]) {
			assert.equal(readTripCode(code), null, code);
		}
	});
});

describe('what to bring', () => {
	it('follows the forecast: heat, a cool evening, wind and rain', () => {
		assert.deepEqual(bring({ max: 40, rain: 0, min: 25, wind: 10 }), ['weather.hot']);
		assert.deepEqual(bring({ max: 31, rain: 0, min: 14, wind: 35 }), ['weather.warm', 'weather.cool', 'weather.windy']);
		assert.deepEqual(bring({ max: 22, rain: 4 }), ['weather.rain']);
		assert.deepEqual(bring({ max: 25, rain: 0, min: 18, wind: 12 }), ['weather.mild']);
	});
});
