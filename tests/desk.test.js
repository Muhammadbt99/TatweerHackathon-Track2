// Beside the phone on a wide screen, a QR code opens the page on a real phone (js/desk.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LIVE, phoneLink } from '../js/desk.js';
import { qrMatrix } from '../js/qr.js';

test('on the live site, the code opens this very page and screen, in the chosen language', () => {
	assert.equal(phoneLink('https://track2.technebula.org/?demo=1#day', 'ar'), 'https://track2.technebula.org/?demo=1&lang=ar#day');
	assert.equal(phoneLink('https://track2.technebula.org/?lang=en#train', 'ar'), 'https://track2.technebula.org/?lang=ar#train');
});

test('a laptop on localhost or its own disk cannot be reached from a phone, so the code opens the live site', () => {
	for (const here of ['http://127.0.0.1:8137/?demo=1#now', 'http://localhost:8000/index.html?demo=1#now', 'http://[::1]:8080/?demo=1#now']) {
		assert.equal(phoneLink(here, 'en'), `${LIVE}?demo=1&lang=en#now`, here);
	}
	assert.equal(phoneLink('file:///home/me/qadimoon/index.html', 'en'), `${LIVE}?lang=en`);
});

test('a phone on the same wifi, using the laptop\'s address, gets that address', () => {
	assert.equal(phoneLink('http://192.168.1.20:8137/#home', 'en'), 'http://192.168.1.20:8137/?lang=en#home');
});

test('every link the desk can make fits in a QR code', () => {
	for (const screen of ['home', 'train', 'day', 'now']) {
		assert.ok(qrMatrix(phoneLink(`http://127.0.0.1:8137/?demo=1#${screen}`, 'ar')).length > 20);
	}
});
