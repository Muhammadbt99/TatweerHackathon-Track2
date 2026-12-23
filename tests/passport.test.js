// The Liwa passport: the rules for stamps, and that every page of data/passport.json is complete and sourced.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stampsFor, isRight, addStamp, isFull, nextPage, lastDay } from '../js/passport.js';
import { SHAPES } from '../js/store.js';

const read = file => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const json = file => JSON.parse(read(file));
const { pages } = json('data/passport.json');

test('a right answer stamps a page once, and all stamps make it full', () => {
  let stamps = {};
  for (const p of pages) {
    assert.equal(isFull(pages, stamps), false);
    assert.equal(p.choices.filter((_, i) => isRight(p, i)).length, 1);
    stamps = addStamp(stamps, p.id, '2026-12-23');
  }
  assert.equal(isFull(pages, stamps), true);
  assert.equal(addStamp(stamps, pages[0].id, '2026-12-30')[pages[0].id], '2026-12-23', 'the first day is kept');
  assert.equal(isFull([], {}), false);
});

test('next goes to the next page without a stamp, round to the start', () => {
  const three = [{ id: 'a' }, { id: 'b' }, { id: 'c' }], d = '2026-12-23';
  assert.equal(nextPage(three, {}), 'a');
  assert.equal(nextPage(three, { a: d }, 'a'), 'b');
  assert.equal(nextPage(three, { b: d, c: d }, 'c'), 'a');
  assert.equal(nextPage(three, { a: d, b: d, c: d }, 'c'), null);
});

test('saved stamps: broken dates and pages we no longer have are dropped', () => {
  assert.deepEqual(SHAPES.passport({ train: '2026-12-23', dates: 'soon', craft: 5 }), { train: '2026-12-23' });
  for (const bad of [[], 'x', 5, null]) assert.equal(SHAPES.passport(bad), null);
  assert.deepEqual(stampsFor(pages, { train: '2026-12-23', gone: '2026-12-23' }), { train: '2026-12-23' });
  assert.deepEqual(stampsFor(pages, null), {});
  assert.equal(lastDay({ a: '2026-12-31', b: '2027-01-02' }), '2027-01-02');
  assert.equal(lastDay({}), null);
});

test('every page is about a place we list, in both languages, with its source', () => {
  const known = new Set([...json('data/places.json').places, ...json('data/stations.json').stations].map(p => p.id));
  const sources = read('docs/sources.md'), drawings = read('js/passport-page.js');
  assert.ok(pages.length >= 6 && pages.length <= 8);
  assert.equal(new Set(pages.map(p => p.id)).size, pages.length);
  assert.ok(new Set(pages.map(p => p.answer)).size > 1, 'the right answer is not always in the same place');
  for (const p of pages) {
    assert.ok(known.has(p.place), `${p.id}: ${p.place}`);
    assert.equal(p.choices.length, 3, p.id);
    for (const words of [p.title, p.stamp, p.fact, p.question, p.look, ...p.choices]) {
      assert.ok(words.en?.trim(), p.id);
      assert.match(words.ar ?? '', /[\u0600-\u06ff]|\d/, p.id);
    }
    assert.ok(p.sources.length, p.id);
    for (const s of p.sources) {
      assert.ok(s.title && /^https:\/\//.test(s.url) && /^\d{4}-\d\d-\d\d$/.test(s.checked), p.id);
      assert.ok(sources.includes(s.url), `${s.url} is not in docs/sources.md`);
    }
    assert.match(drawings, new RegExp(`\\n  ${p.id}: \\{ ink:`), `${p.id} has no stamp`);
  }
});
