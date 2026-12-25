// An owner's sentence into the form, a shop found again, answers to wishes, and where visitors came from.
import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readBusiness } from '../js/read-business.js';
import { SAY_WORDS, fillForm, fromClaude } from '../js/say-it.js';
import { heardText, spokenPieces } from '../js/speech.js';
import { FIND_WORDS, findShops, near, shelf } from '../js/find-again.js';
import { ANSWER_WORDS, strength } from '../js/wish-answers.js';
import { FROM_WORDS, sourceOf } from '../js/came-from.js';
import { ONLINE_SHOPS } from '../js/online-shops.js';
import { EXAMPLE_WISHES, WISHES } from '../js/wishes.js';
import { EXAMPLE_FOOD, examplesFor } from '../js/example-food.js';
import { checkListing } from '../js/listing.js';

const data = name => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), 'utf8')).places;
const menu = found => found.menu.map(i => [i.name, i.nameAr, i.price]);

test('a sentence, with or without commas, becomes the same fields', () => {
  for (const said of ['Palm Cafe, coffee twelve dirhams, karak five, open eight to eleven at night', 'palm cafe coffee twelve dirhams karak five open eight to eleven at night']) {
    const found = readBusiness(said);
    assert.deepEqual([found.name, found.kind, found.about], ['Palm Cafe', 'cafe', 'Open 20:00 to 23:00'], said);
    assert.deepEqual(menu(found), [['Coffee', 'قهوة', 12], ['Karak', 'كرك', 5]]);
  }
});

test('the same in Arabic: number words, Arabic digits, hours with ordinals', () => {
  for (const said of ['مقهى النخلة، قهوة اثنا عشر درهمًا، كرك خمسة، مفتوح من ثمانية إلى أحد عشر ليلًا', 'مقهى النخلة قهوة ١٢ درهم وكرك بخمسة دراهم مفتوح من الثامنة إلى الحادية عشرة ليلا']) {
    const found = readBusiness(said);
    assert.deepEqual([found.name, found.kind, found.about], ['مقهى النخلة', 'cafe', 'مفتوح من 20:00 إلى 23:00'], said);
    assert.deepEqual(menu(found), [['Coffee', 'قهوة', 12], ['Karak', 'كرك', 5]]);
  }
  const grill = readBusiness('مطعم الواحة برياني خمسة وعشرين درهم ومندي ثلاثين ونص درهم وشاي درهمين');
  assert.deepEqual(menu(grill), [['Biryani', 'برياني', 25], ['Mandi', 'مندي', 30.5], ['Tea', 'شاي', 2]]);
});

test('prices: halves, hundreds, decimals and a number that counts pieces', () => {
  assert.deepEqual(menu(readBusiness('Liwa Grill, mixed grill one hundred and twenty dirhams, cake twenty two and a half, juice 12,50 dirhams, luqaimat 10 pieces for ten dirhams')).map(i => [i[0], i[2]]),
    [['Mixed grill', 120], ['Cake', 22.5], ['Juice', 12.5], ['Luqaimat 10 pieces', 10]]);
});

test('hours we cannot be sure of stay as they were said', () => {
  const about = said => readBusiness(said).about;
  assert.equal(about('open 8 to 11'), 'Open 8 to 11');
  assert.equal(about('open 9 to 5'), 'Open 09:00 to 17:00');
  assert.equal(about('open from 4 pm to midnight'), 'Open 16:00 to 00:00');
  assert.equal(about('open 10am-2am'), 'Open 10:00 to 02:00');
  assert.equal(about('open 18:00 to 23:30'), 'Open 18:00 to 23:30');
});

test('a phone number goes in the phone box and never in the menu', () => {
  const found = readBusiness('Umm Saeed Kitchen karak two dirhams my number is ٠٥٠ ١٢٣ ٤٥٦٧');
  assert.equal(found.phone, '050 123 4567');
  assert.deepEqual(menu(found), [['Karak', 'كرك', 2]]);
  assert.equal(readBusiness('Tea 10, cake 20, juice 15').phone, null);
});

test('nothing said, nothing filled', () => {
  for (const said of ['', '   ', ',,,', '12']) assert.deepEqual(readBusiness(said), { name: null, kind: null, about: null, phone: null, menu: [] }, said);
  for (const said of ['x'.repeat(5000), '9 '.repeat(400), 'to to to at at', 'open to', 'من الى ليلا']) assert.doesNotThrow(() => readBusiness(said));
});

const blank = () => ({ name: '', kind: 'restaurant', about: '', phone: '', whatsapp: '', lat: 23.13, lon: 53.79, station: 'liwa', cover: null, facts: [], menu: [{ name: '', price: '', photo: null, file: null }] });

test('what the owner typed is kept; what an earlier sentence filled is replaced; every filled field is marked', () => {
  const form = { ...blank(), name: 'My own name' };
  assert.equal(fillForm(form, readBusiness('Palm Cafe, coffee 12, open 8 to 11 at night')), true);
  assert.equal(form.name, 'My own name');
  assert.deepEqual([...form.heard].sort(), ['about', 'kind']);
  assert.deepEqual(form.menu.map(i => [i.name, i.price, i.heard]), [['Coffee', 12, true]]);
  fillForm(form, readBusiness('Palm Cafe, karak 5, open 9 to 10 at night'));
  assert.deepEqual(form.menu.map(i => i.name), ['Karak']);
  assert.equal(form.about, 'Open 21:00 to 22:00');
  assert.equal(fillForm(blank(), readBusiness('')), false);
  const { body, wrong } = checkListing(form); // the marks stay on the phone
  assert.equal(wrong, undefined);
  assert.equal(JSON.stringify(body).includes('heard'), false);
});

test('Claude’s fields take the same shape, with the phone read here', () => {
  const said = 'Palm Cafe coffee 12 call 050 123 4567';
  const found = fromClaude({ name: 'Palm Cafe', kind: 'cafe', about: 'By the park', opens: '20:00', closes: '23:00', menu: [{ name: 'Coffee', nameAr: null, price: 12 }] }, readBusiness(said), said);
  assert.deepEqual([found.about, found.phone], ['By the park. Open 20:00 to 23:00', '050 123 4567']);
});

test('speech: growing guesses are not written twice, and long answers are read in pieces', () => {
  const results = list => list.map(t => [{ transcript: t }]);
  assert.equal(heardText(results(['palm', 'palm cafe', 'palm cafe coffee'])), 'palm cafe coffee');
  assert.equal(heardText(results(['palm cafe', ' coffee twelve'])), 'palm cafe coffee twelve');
  assert.deepEqual(spokenPieces('It is 23.5 km. Go at 14:10!\nOk'), ['It is 23.5 km.', 'Go at 14:10!', 'Ok']);
});

const real = { id: 'aaaaaaaaaaaaaaaa', name: 'Umm Saeed Kitchen', kind: 'stall', station: 'liwa', about: 'Fresh every evening', phone: '+971501234567', whatsapp: '+971501234567', lat: 23.14, lon: 53.77,
  menu: [{ name: 'Luqaimat', nameAr: 'لقيمات', price: 10 }, { name: 'Karak', nameAr: null, price: 2 }] };
const known = shelf({ local: [real], online: ONLINE_SHOPS, places: data('places'), eat: data('eat') });
const found = (text, station) => findShops(text, known, station);

test('found again by what they sold, in either language and misspelt, with the reason', () => {
  for (const text of ['luqaimat', 'some lugaimat', 'I bought luqaymat', 'لقيمات', 'اللقيمات']) {
    const { hits } = found(text);
    assert.equal(hits[0]?.place.id, real.id, text);
    assert.equal(hits[0].why.by, 'sells');
    assert.equal(hits[0].why.what.en, 'Luqaimat');
  }
  assert.equal(found('كرك').hits[0].place.id, real.id); // the menu has only English
  assert.equal(found('sidr honey in a small jar').hits[0].place.id, 'al-dhafra-honey');
  assert.equal(found('عسل سدر').hits[0].place.id, 'al-dhafra-honey');
});

test('several that fit ask for one more detail; none is said plainly', () => {
  const dates = found('dates');
  assert.ok(dates.hits.length > 1);
  assert.equal(dates.ask, 'station');
  assert.ok(found('dates', 'liwa').hits.every(h => [null, 'liwa'].includes(h.place.station)));
  assert.deepEqual(found('a red bicycle'), { hits: [], ask: null });
  for (const text of ['', 'liwa', 'the shop in', '12345']) assert.doesNotThrow(() => found(text));
  assert.deepEqual(found('Liwa').hits, []); // half the names have it
});

test('a closed place is never offered, and only a kind of place is called just that', () => {
  assert.equal(known.some(p => p.id === 'zorba-snacks'), false);
  assert.ok(found('cafe').hits.every(h => ['kind', 'named', 'about'].includes(h.why.by)));
  assert.equal(near('cake', 'coke'), false);
  assert.equal(near('machboos', 'machbos'), true);
});

test('where a visit came from', () => {
  assert.equal(sourceOf('qr', 'a', 'a'), 'scan');
  assert.equal(sourceOf('share', 'a', 'a'), 'link');
  assert.equal(sourceOf('own', 'a', 'a'), null);
  assert.equal(sourceOf('qr', 'a', 'b'), 'app');
  for (const src of [null, 'x', 'toString']) assert.equal(sourceOf(src, 'a', 'a'), 'app');
});

test('the strength of a wish: days and answers, in right Arabic, and nothing from an older server', () => {
  assert.equal(strength({ days: 5, answers: 2 }, 'en'), 'on 5 days · 2 businesses answered');
  assert.equal(strength({ days: 1, answers: 0 }, 'en'), 'on 1 day · no business answered yet');
  assert.equal(strength({ days: 2, answers: 1 }, 'ar'), 'في يومين · أجاب نشاط واحد');
  assert.equal(strength({ days: 11, answers: 3 }, 'ar'), 'في 11 يومًا · أجابت 3 أنشطة');
  assert.equal(strength({ n: 4 }, 'en'), '');
});

test('the example is one of our made-up businesses, and it does sell coffee', () => {
  assert.ok(EXAMPLE_FOOD.find(p => p.id === 'example-stall').menu.some(i => /coffee/i.test(i.name)));
  assert.ok(EXAMPLE_WISHES.every(w => (WISHES.includes(w.what) || w.kind) && w.days <= w.n));
  assert.equal(findShops('luqaimat', shelf({ examples: examplesFor('liwa', 'en') })).hits[0].place.example, true);
});

test('both languages have the same words', () => {
  for (const words of [SAY_WORDS, FIND_WORDS, FROM_WORDS]) assert.deepEqual(Object.keys(words.en), Object.keys(words.ar));
  for (const key of Object.keys(ANSWER_WORDS.en)) assert.ok(key in ANSWER_WORDS.ar, key);
});
