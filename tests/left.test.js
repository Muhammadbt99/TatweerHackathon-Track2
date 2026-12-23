// "Food left today" (js/left.js): what an owner may send, and when it goes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkLeft, exampleUntil, isLeft, leftPrice, portionsText } from '../js/left.js';
import { examplesFor } from '../js/example-food.js';
import { setLanguage } from '../js/words.js';

const at = time => Date.parse(`2026-12-19T${time}:00+04:00`);
const good = { what: ' Machboos ', n: '5', price: '12.5', free: false, until: '21:00' };

test('what an owner types is made ready to send', () => {
  assert.deepEqual(checkLeft(good, at('18:00')).body, { what: 'Machboos', n: 5, price: 12.5, until: '21:00' });
  assert.deepEqual(checkLeft({ ...good, n: '٥', price: '٢٥' }, at('18:00')).body, { what: 'Machboos', n: 5, price: 25, until: '21:00' });
  assert.equal(checkLeft({ ...good, price: 'x', free: true }, at('18:00')).body.price, 0);
});

test('the first thing that is wrong is named', () => {
  for (const [change, wrong] of [[{ what: ' ' }, 'what'], [{ what: 'x'.repeat(61) }, 'what'], [{ n: '' }, 'n'], [{ n: '0' }, 'n'], [{ n: '100' }, 'n'], [{ n: '2.5' }, 'n'],
    [{ price: '' }, 'price'], [{ price: 'ten' }, 'price'], [{ price: '10001' }, 'price'], [{ until: '' }, 'until'], [{ until: '18:00' }, 'until'], [{ until: '09:00' }, 'until']]) {
    assert.deepEqual(checkLeft({ ...good, ...change }, at('18:00')), { wrong }, JSON.stringify(change));
  }
});

test('it goes at its time, and does not come back the next morning', () => {
  const left = { date: '2026-12-19', what: 'Machboos', n: 5, price: 10, until: '21:00' };
  assert.equal(isLeft(left, at('20:59')), true);
  assert.equal(isLeft(left, at('21:00')), false);
  assert.equal(isLeft(left, at('09:00') + 24 * 3600000), false);
  assert.equal(isLeft(null, at('20:00')), false);
});

test('portions and price in both languages', () => {
  setLanguage('ar');
  assert.deepEqual([1, 2, 3, 10, 11, 99].map(portionsText), ['حصة واحدة', 'حصتان', '3 حصص', '10 حصص', '11 حصة', '99 حصة']);
  setLanguage('en');
  assert.deepEqual([1, 2, 5].map(portionsText), ['1 portion', '2 portions', '5 portions']);
  assert.equal(leftPrice({ price: 0 }), 'Free');
  assert.equal(leftPrice({ price: 12.5 }), 'Dh 12.5 each');
});

test('the examples have food left only when the demo asks for it, and always at a time still to come', () => {
  assert.ok(examplesFor('liwa', 'en').every(p => p.left === null));
  assert.equal(exampleUntil(at('18:20')), '20:00');
  assert.equal(exampleUntil(at('23:20')), '23:59');
  assert.equal(exampleUntil(at('01:13')), '22:00');
  const ends = { date: '2026-12-19', until: exampleUntil(at('18:20')) };
  for (const [station, count] of [['liwa', 2], ['madinat-zayed', 1]]) {
    const some = examplesFor(station, 'ar', 0, ends).filter(p => isLeft(p.left, at('18:20')));
    assert.equal(some.length, count);
    assert.ok(some.every(p => p.example && typeof p.left.what === 'string'));
  }
});
