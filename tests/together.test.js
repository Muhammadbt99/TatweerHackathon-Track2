import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { KINDS, NEEDS, STATUSES, EXAMPLE, byArrival, calendarOf, example, exampleDay, homeAfter, readHash, readWants, trainsFor, wrongField } from '../js/together.js';
import { WORDS } from '../js/words.js';

const good = { title: 'Farm morning', kind: 'farm', place: 'The gate', date: '2026-12-26', begin: 600, station: 'liwa', seats: 0, note: '', wants: [], open: false };

test('the page and the server agree on kinds, needs and statuses, and every one has words', () => {
  const py = readFileSync(new URL('../gatherings.py', import.meta.url), 'utf8');
  for (const [name, list] of [['KINDS', KINDS], ['NEEDS', NEEDS], ['STATUSES', STATUSES]]) {
    assert.deepEqual(new RegExp(`^${name} = \\((.*?)\\)`, 'm').exec(py)[1].match(/\w+/g), list);
  }
  for (const lang of ['en', 'ar']) {
    for (const k of KINDS) assert.ok(WORDS[lang].together.kinds[k], `${lang} ${k}`);
    for (const k of NEEDS) assert.ok(WORDS[lang].together.needs[k], `${lang} ${k}`);
    for (const k of STATUSES) assert.ok(WORDS[lang].together.statuses[k], `${lang} ${k}`);
  }
});

test('a good gathering passes, and a wrong one names its field', () => {
  assert.equal(wrongField(good, '2026-12-23'), null);
  for (const [change, field] of [[{ title: ' ' }, 'title'], [{ place: '' }, 'place'], [{ note: 'see www.x.y' }, 'link'], [{ date: '2026-12-22' }, 'date'], [{ date: '' }, 'date'],
    [{ begin: NaN }, 'begin'], [{ seats: 1.5 }, 'seats'], [{ wants: [{ what: 'a', many: 0 }] }, 'wants']]) assert.equal(wrongField({ ...good, ...change }, '2026-12-23'), field);
});

test('the bring list reads numbers before or after, in both kinds of digits', () => {
  assert.deepEqual(readWants('20 chairs\ndates 3\n\nA big pot\n٥ أكواب\n10 x cups'),
    [{ what: 'chairs', many: 20 }, { what: 'dates', many: 3 }, { what: 'A big pot', many: 1 }, { what: 'أكواب', many: 5 }, { what: 'cups', many: 10 }]);
});

test('arrivals are added up by train, with the road last', () => {
  const rows = byArrival([{ n: 1, people: 2, train: null, came: false }, { n: 2, people: 4, train: 930, came: true }, { n: 3, people: 3, train: 930, came: false }, { n: 4, people: 1, train: 560, came: false }]);
  assert.deepEqual(rows.map(r => [r.train, r.people, r.came, r.groups.length]), [[560, 1, 0, 1], [930, 7, 4, 2], [null, 2, 0, 1]]);
});

test('links: guests get the number, only the host has the key', () => {
  assert.deepEqual(readHash(`#g=${'a'.repeat(16)}`), { id: 'a'.repeat(16), key: null });
  assert.equal(readHash(`#g=${'a'.repeat(16)}&key=${'b'.repeat(32)}`).key, 'b'.repeat(32));
  assert.equal(readHash('#g=../../x'), null);
  assert.equal(readHash(''), null);
});

test('trains that get in before it begins are offered; if none do, all are', () => {
  assert.deepEqual(trainsFor([560, 930, 1120], 1000), [560, 930]);
  assert.deepEqual(trainsFor([930], 600), [930]);
});

test('the last train home for something that starts at a given time', () => {
  const table = { arrive: [560, 930], home: [580, 1160, 1280, 1495] };
  assert.deepEqual(homeAfter(table, 600), { known: true, last: 1495, be: 1465 });
  assert.deepEqual(homeAfter({ ...table, home: [1175] }, 1080), { known: true, last: 1175, be: 1145 });
  assert.equal(homeAfter({ ...table, home: [1175] }, 1150).last, null, 'at the station by 19:05 is before it starts');
  assert.deepEqual(homeAfter({ arrive: [], home: [] }, 600), { known: false });
});

test('the calendar file has the right time in the UAE and cannot be broken by a title', () => {
  const text = calendarOf({ ...good, id: 'a'.repeat(16), title: 'Tea, dates; and\nEND:VCALENDAR' }, 'https://x', 'en', 0);
  assert.match(text, /DTSTART:20261226T060000Z/);
  assert.equal(text.match(/^END:VCALENDAR/gm).length, 1);
});

test('the example is always still to come', () => {
  assert.equal(exampleDay(Date.parse('2026-12-26T08:00:00Z')), '2026-12-26');
  assert.equal(exampleDay(Date.parse('2026-12-26T19:50:00Z')), '2026-12-27');
});

test('the example works like the server: count, change, full, off', async () => {
  const words = { title: 'A', kind: 'help', place: 'B', note: '', wants: [{ what: 'Bags', many: 30 }, { what: 'Gloves', many: 40 }] };
  const them = example(words, [560, 930, 1005], Date.parse('2026-12-26T08:00:00Z')), { id } = EXAMPLE;
  assert.equal((await them.look(id)).coming, 40);
  assert.equal((await them.look(id)).key, undefined);
  await them.come(id, 'g', { people: 3, train: 930, needs: ['lift'], brings: [1, 0] });
  await them.come(id, 'g', { people: 5, train: 930, needs: [], brings: [2, 0] });
  const seen = await them.screen(id);
  assert.deepEqual([seen.coming, seen.brought, seen.needs], [45, [14, 6], { lift: 1, steps: 1 }]);
  assert.deepEqual(seen.lifts.map(x => x.people), [4], 'who to pick up, and from which train');
  await them.come(id, 'r', { people: 2, train: null, needs: ['lift'], brings: [0, 0] });
  assert.deepEqual((await them.screen(id)).lifts.map(x => [x.train === null, x.people]), [[false, 4], [true, 2]], 'a bus passenger is not lost');
  await them.leave(id, 'r');
  await assert.rejects(them.come(id, 'h', { people: 60, train: null, needs: [], brings: [0, 0] }), { why: 'full' });
  await them.say(id, EXAMPLE.key, 'off', '');
  await assert.rejects(them.come(id, 'g', { people: 1, train: null, needs: [], brings: [0, 0] }), { why: 'full' });
});
