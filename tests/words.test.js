import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WORDS, setLanguage, t, pick, dateText } from '../js/words.js';

const flat = (o, path = '') => Object.entries(o).flatMap(([k, v]) =>
  typeof v === 'object' ? flat(v, `${path}${k}.`) : [[path + k, v]]);

test('English and Arabic have exactly the same words', () => {
  assert.deepEqual(flat(WORDS.ar).map(x => x[0]).sort(), flat(WORDS.en).map(x => x[0]).sort());
});

test('both languages use the same {blanks}', () => {
  const ar = new Map(flat(WORDS.ar));
  for (const [key, en] of flat(WORDS.en)) {
    const blanks = s => (s.match(/\{\w+\}/g) ?? []).sort();
    assert.deepEqual(blanks(ar.get(key)), blanks(en), key);
  }
});

test('words follow the chosen language, and names fall back to English', () => {
  setLanguage('ar');
  assert.equal(t('phase.leave'), WORDS.ar.phase.leave);
  assert.equal(pick({ en: 'Liwa', ar: 'ليوا' }), 'ليوا');
  assert.equal(pick({ en: 'Liwa' }), 'Liwa');
  assert.match(dateText('2026-12-12'), /12/);
  setLanguage('en');
  assert.equal(t('drive', { n: 9 }), 'About 9 min drive');
  assert.equal(pick('Plain'), 'Plain');
});
