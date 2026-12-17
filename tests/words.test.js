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

// ---- a train home after midnight ----

test('a time after midnight says "next day", and the leave-by line names the date of the train', async () => {
  const { nextDayText, clockDay, leaveByText } = await import('../js/words.js');
  setLanguage('en');
  assert.equal(nextDayText(1439), '');
  assert.equal(nextDayText(1495), 'next day');
  assert.equal(clockDay(1495), '00:55 (next day)');
  assert.equal(clockDay(1400), '23:20');
  assert.equal(leaveByText({ date: '2026-12-19', depart: 1160 }, '19:20'), 'For the 19:20 train, leave by');
  assert.equal(leaveByText({ date: '2026-12-19', depart: 1495 }, '00:55'), 'For the 00:55 train on Sun 20 Dec, leave by');
  assert.equal(leaveByText({ date: '2027-01-02', depart: 1440 + 580 }, '09:40'), 'For the 09:40 train on Sun 3 Jan, leave by');
  setLanguage('ar');
  assert.equal(nextDayText(1495), WORDS.ar.nextDay);
  assert.match(leaveByText({ date: '2026-12-19', depart: 1495 }, '00:55'), /00:55.*20/);
  setLanguage('en');
});

test("Arabic says دقائق for 3 to 10 minutes, and keeps دقيقة otherwise", async () => {
	const { t } = await import("../js/words.js");
	assert.equal(t("drive", { n: 7 }, "ar"), "نحو 7 دقائق بالسيارة");
	assert.equal(t("drive", { n: 15 }, "ar"), "نحو 15 دقيقة بالسيارة");
	assert.equal(t("cost.title", { people: "1 person" }, "en"), "Cost of the day, 1 person:");
	assert.equal(typeof t("history.title"), "string");
	assert.notEqual(t("history.title", {}, "en"), "history.title", "the history words are not hidden by another key");
});
