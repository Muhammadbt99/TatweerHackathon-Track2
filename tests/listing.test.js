import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { WORDS } from '../js/words.js';
import { KINDS, basket, uaeNumber, latinDigits, placeFromLink, checkListing, listingLink, scanLink, directionsLink } from '../js/listing.js';

const FORM = { name: ' Umm Saeed Kitchen ', kind: 'stall', about: '', lat: 23.14, lon: 53.79, station: 'liwa', phone: '050 123 4567',
  whatsapp: '', cover: null, menu: [{ name: 'Luqaimat', price: '١٠' }, { name: '  ', price: '' }] };

describe('business listings', () => {
  it('reads UAE numbers the way owners type them, in either digits', () => {
    assert.equal(uaeNumber('050 123 4567'), '+971501234567');
    assert.equal(uaeNumber('+971 2 894 8000'), '+97128948000');
    assert.equal(uaeNumber('00971501234567'), '+971501234567');
    assert.equal(uaeNumber('٠٥٠ ١٢٣ ٤٥٦٧'), '+971501234567');
    assert.equal(uaeNumber('12345'), null);
    assert.equal(uaeNumber('+44 20 7946 0000'), null);
    assert.equal(latinDigits('٢٣٫١٤، ٥٣٫٧٩'), '23.14, 53.79');
  });

  it('finds the place in map numbers or a long maps link', () => {
    assert.deepEqual(placeFromLink('23.14321, 53.78654'), { lat: 23.14321, lon: 53.78654 });
    assert.deepEqual(placeFromLink('https://www.google.com/maps/place/x/@23.1401,53.7902,17z'), { lat: 23.1401, lon: 53.7902 });
    assert.deepEqual(placeFromLink('https://maps.apple.com/?ll=23.2,53.8&q=x'), { lat: 23.2, lon: 53.8 });
    assert.deepEqual(placeFromLink('٢٣٫١٤، ٥٣٫٧٩'), { lat: 23.14, lon: 53.79 });
    assert.equal(placeFromLink('maps.app.goo.gl/abc'), null);
    assert.deepEqual(placeFromLink('https://www.google.com/maps/place/x/@23.2,53.9,12z/data=!3d23.1401!4d53.7902'), { lat: 23.1401, lon: 53.7902 }, 'the pin, not the middle of the map');
  });

  it('checks a listing before sending: trims, drops empty items, and says what is wrong', () => {
    const { body } = checkListing(FORM);
    assert.equal(body.name, 'Umm Saeed Kitchen');
    assert.deepEqual(body.menu, [{ name: 'Luqaimat', nameAr: null, price: 10, photo: null }]);
    assert.equal(checkListing({ ...FORM, name: ' ' }).wrong, 'name');
    assert.equal(checkListing({ ...FORM, lat: null }).wrong, 'where');
    assert.equal(checkListing({ ...FORM, lat: 25.2, lon: 55.3 }).wrong, 'far');
    assert.equal(checkListing({ ...FORM, phone: '123' }).wrong, 'phone');
    assert.equal(checkListing({ ...FORM, menu: [{ name: 'x', price: 'abc' }] }).wrong, 'price');
    const priced = price => checkListing({ ...FORM, menu: [{ name: 'x', price }] });
    for (const [typed, price] of [['12,5', 12.5], ['Dh 10', 10], ['1.999', 2], [' ', null], ['0', 0], [8, 8], ['1,200', 1200]]) assert.equal(priced(typed).body.menu[0].price, price, typed);
    for (const typed of ['0x10', '1e3', '-1', '20000']) assert.equal(priced(typed).wrong, 'price', typed);
  });

  it('adds up a basket: only what was picked, and items with no price add nothing', () => {
    const menu = [{ name: 'Luqaimat', price: 10 }, { name: 'Karak', price: 2 }, { name: 'Dates', price: null }];
    const b = basket(menu, { 0: 2, 2: 1 });
    assert.deepEqual(b.lines.map(l => [l.item.name, l.n]), [['Luqaimat', 2], ['Dates', 1]]);
    assert.equal(b.total, 20);
    assert.equal(b.count, 3);
  });

  it('builds the links to share, to print and to get there', () => {
    assert.equal(listingLink('0123456789abcdef', 'https://example.org/mine.html'), 'https://example.org/l/0123456789abcdef?src=share');
    assert.equal(scanLink('0123456789abcdef', 'https://example.org/mine.html'), 'https://example.org/l/0123456789abcdef?src=qr');
    assert.equal(directionsLink({ lat: 23.14, lon: 53.79 }), 'https://www.google.com/maps/dir/?api=1&destination=23.14,53.79');
  });
});

it('the page and the server offer the same kinds of business, each with words in both languages', () => {
  const py = readFileSync(new URL('../listings.py', import.meta.url), 'utf8');
  assert.deepEqual(/^KINDS = \((.*?)\)/m.exec(py)[1].match(/\w+/g), KINDS);
  for (const lang of ['en', 'ar']) for (const k of KINDS) assert.ok(WORDS[lang].food.kind[k], `${lang} ${k}`);
});

it('a hotel or a tour company can be added with no menu', () => {
  for (const kind of ['hotel', 'tour']) assert.equal(checkListing({ ...FORM, kind, menu: [] }).body?.kind, kind);
});

it('good to know: the same list as the server, only what was ticked, and words for each in both languages', async () => {
  const { FACTS } = await import('../js/listing.js'), { t } = await import('../js/words.js');
  const server = (await import('node:fs')).readFileSync(new URL('../listings.py', import.meta.url), 'utf8').match(/^FACTS = \((.+)\)$/m)[1];
  assert.deepEqual(FACTS, [...server.matchAll(/"([^"]+)"/g)].map(m => m[1]));
  const form = { name: 'Shop', about: '', kind: 'shop', lat: 23.1, lon: 53.7, station: 'liwa', menu: [], phone: '', whatsapp: '' };
  assert.deepEqual(checkListing(form).body.facts, []);
  assert.deepEqual(checkListing({ ...form, facts: ['lang-ar', 'no-steps', 'made-up'] }).body.facts, ['no-steps', 'lang-ar']);
  for (const lang of ['en', 'ar']) for (const f of FACTS) assert.notEqual(t(`food.facts.${f}`, {}, lang), `food.facts.${f}`);
});

it('asking for the screen needs a number to reach them on', () => {
  const form = { name: 'Shop', about: '', kind: 'shop', lat: 23.1, lon: 53.7, station: 'liwa', menu: [], phone: '', whatsapp: '', screen: true };
  assert.deepEqual(checkListing(form), { wrong: 'reach' });
  assert.equal(checkListing({ ...form, phone: '0501234567' }).body.screen, true);
  assert.equal(checkListing({ ...form, screen: undefined }).body.screen, false);
});
