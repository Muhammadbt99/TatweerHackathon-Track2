import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { arrival, boardFor, boardSays, cafeDay, cafeNow, canReceive, countsFile, isVisit, makeVisit, newId, sameVisit, sentEntry, trainArrived } from '../js/visits.js';
import { withExample, EXAMPLE_ID } from '../js/example.js';
import { shape } from '../js/data.js';
import { suggestPlan } from '../js/planner.js';
import { trip } from './fixtures/data.js';

const { good, alsoGood, bad } = JSON.parse(readFileSync(new URL('fixtures/visits.json', import.meta.url), 'utf8'));
const visit = (extra = {}) => ({ ...good, key: 1, came: false, ...extra });

test('a visit carries the plan and nothing about the person', () => {
  const v = makeVisit({ id: newId(), place: 'cafe', trip: trip(), begin: 665, demo: false });
  assert.deepEqual({ ...v, id: 'x' }, { id: 'x', place: 'cafe', date: '2026-12-12', people: 4, expected: 665, trainIn: 620, trainHome: 830, demo: false });
  assert.ok(isVisit(v));
});

test('every visit gets its own secret number', () => {
  const ids = new Set(Array.from({ length: 200 }, newId));
  assert.equal(ids.size, 200);
  for (const id of ids) assert.match(id, /^[0-9a-f]{32}$/);
});

test('good visits are accepted, and anything strange or extra is not', () => {
  for (const extra of [{}, ...alsoGood]) assert.ok(isVisit({ ...good, ...extra }), JSON.stringify(extra));
  for (const extra of bad) assert.ok(!isVisit({ ...good, ...extra }), JSON.stringify(extra));
  for (const key of Object.keys(good)) {
    const { [key]: _, ...rest } = good;
    assert.ok(!isVisit(rest), `without ${key}`);
  }
  for (const x of [null, undefined, '', 5, [], {}]) assert.ok(!isVisit(x));
});

test('a cafe’s day ends at four in the morning', () => {
  assert.deepEqual(cafeDay('2026-12-19', 955), { date: '2026-12-19', minutes: 955 });
  assert.deepEqual(cafeDay('2026-12-19', 1470), { date: '2026-12-19', minutes: 1470 });  // 00:30: still tonight
  assert.deepEqual(cafeDay('2026-12-19', 1680), { date: '2026-12-20', minutes: 240 });   // 04:00: a new day
  assert.deepEqual(cafeDay('2026-12-20', 30), { date: '2026-12-19', minutes: 1470 });    // a train at 00:30
  assert.deepEqual(cafeDay('2026-12-31', 1680), { date: '2027-01-01', minutes: 240 });
});

test('the cafe’s clock is the UAE clock, wherever the screen was bought', () => {
  assert.deepEqual(cafeNow(Date.UTC(2026, 11, 19, 11, 30)), { date: '2026-12-19', minutes: 930 });
  assert.deepEqual(cafeNow(Date.UTC(2026, 11, 19, 22, 0)), { date: '2026-12-19', minutes: 1560 }); // 02:00 in the UAE
});

test('a late-night stop lands on the right evening', () => {
  const v = makeVisit({ id: good.id, place: 'cafe', trip: trip({ depart: 1495 }), begin: 1460, demo: false });
  assert.equal(v.date, '2026-12-12');
  assert.equal(v.expected, 1460);
  assert.equal(v.trainHome, 55);
  assert.ok(isVisit(v));
});

test('a real place needs its owner to agree AND a board that answers', () => {
  const real = { id: 'cafe', ownerAgreed: true }, demo = false;
  assert.equal(canReceive(real, { demo, boards: ['cafe'] }), true);
  assert.equal(canReceive(real, { demo, boards: [] }), false);
  assert.equal(canReceive(real, { demo, boards: ['farm'] }), false);
  for (const ownerAgreed of [false, null, undefined, 'yes', 1]) {
    assert.equal(canReceive({ ...real, ownerAgreed }, { demo, boards: ['cafe'] }), false);
  }
});

test('the demo only ever uses the made-up place, and the made-up place is only ever in the demo', () => {
  const real = { id: 'cafe', ownerAgreed: true }, example = { id: 'example-cafe', ownerAgreed: false, example: true };
  assert.equal(canReceive(example, { demo: true, boards: [] }), true);
  assert.equal(canReceive(real, { demo: true, boards: ['cafe'] }), false);
  assert.equal(canReceive({ ...example, ownerAgreed: true }, { demo: false, boards: ['example-cafe'] }), false);
});

test('we notice when the plan has moved since you sent it', () => {
  const later = { ...good, id: 'f'.repeat(32), expected: 970 };
  assert.equal(boardSays(null, good), 'nothing');
  assert.equal(boardSays(null, null), null);
  assert.equal(boardSays(good, { ...good, id: 'f'.repeat(32) }), 'same'); // the secret number is not part of the plan
  assert.equal(boardSays(good, later), 'moved');
  assert.equal(boardSays(good, { ...good, people: 5 }), 'moved');
  assert.equal(boardSays(good, null), 'gone');
  assert.ok(sameVisit(good, Object.fromEntries(Object.entries(good).reverse())));
});

test('the countdown: in 25 minutes, any minute, 12 minutes ago, came', () => {
  const v = visit({ expected: 970 });
  assert.deepEqual(arrival(v, 945), { state: 'in', n: 25 });
  assert.deepEqual(arrival(v, 944.2), { state: 'in', n: 26 });
  assert.deepEqual(arrival(v, 969.5), { state: 'in', n: 1 });
  assert.equal(arrival(v, 970).state, 'now');
  assert.equal(arrival(v, 979.9).state, 'now');
  assert.deepEqual(arrival(v, 982), { state: 'ago', n: 12 });
  assert.equal(arrival({ ...v, came: true }, 982).state, 'came');
});

test('a board speaks in visit ids, but the phone keeps its visits by place', () => {
  const sent = {
    cafe: { id: 'visit-one', visit: good, came: false },
    fort: { id: 'visit-two', visit: null, came: true },
  };
  assert.equal(sentEntry(sent, 'visit-one')?.[0], 'cafe');
  assert.equal(sentEntry(sent, 'visit-two')?.[0], 'fort');
  assert.equal(sentEntry(sent, 'not-a-visit'), null);
});

test('the cafe can only say they came after their train has arrived', () => {
  const v = visit({ expected: 955, trainIn: 930 }); // the 15:30 train, expected at 15:55
  assert.equal(trainArrived(v, 929), false);
  assert.equal(trainArrived(v, 930), true);
  assert.equal(trainArrived(v, 1200), true);
  // a train just after midnight still belongs to the night before
  assert.equal(trainArrived({ ...v, expected: 1470, trainIn: 30 }, 1200), false);
  assert.equal(trainArrived({ ...v, expected: 1470, trainIn: 30 }, 1469), false);
  assert.equal(trainArrived({ ...v, expected: 1470, trainIn: 30 }, 1470), true);
  // and a visit at 00:20 after a 23:30 train
  assert.equal(trainArrived({ ...v, expected: 1460, trainIn: 1410 }, 1409), false);
  assert.equal(trainArrived({ ...v, expected: 1460, trainIn: 1410 }, 1410), true);
});

test('the board shows today only, with who comes next at the top', () => {
  const visits = [
    visit({ key: 1, expected: 800 }),                        // an hour and a half late: no longer "next"
    visit({ key: 2, expected: 980, people: 2 }),
    visit({ key: 3, expected: 900, people: 3, came: true }), // already here
    visit({ key: 4, expected: 930, people: 1 }),             // a bit late, but still next
    visit({ key: 5, date: '2026-12-20', people: 6 }),
    visit({ key: 6, date: '2026-12-20', people: 1 }),
    visit({ key: 7, date: '2026-12-18' }),
  ];
  const board = boardFor(visits, { date: '2026-12-19', minutes: 940 });
  assert.deepEqual(board.lines.map(v => v.key), [4, 2, 1, 3]);
  assert.equal(board.expected, 10);
  assert.equal(board.came, 3);
  assert.deepEqual(board.later, [{ date: '2026-12-20', people: 7 }]);
});

test('an empty board is still a board', () => {
  assert.deepEqual(boardFor([], { date: '2026-12-19', minutes: 940 }), { lines: [], expected: 0, came: 0, later: [] });
});

test('two groups at the same time always keep the same order', () => {
  const a = visit({ key: 1 }), b = visit({ key: 2 });
  const clock = { date: good.date, minutes: 900 };
  assert.deepEqual(boardFor([a, b], clock).lines, boardFor([b, a], clock).lines);
});

test('the download has counts only', () => {
  assert.equal(countsFile([]), 'date,place,expected,people,came\n');
  assert.equal(countsFile([{ date: '2026-12-19', place: 'palm-cafe', expected: 3, people: 9, came: 4 }]),
    'date,place,expected,people,came\n2026-12-19,palm-cafe,3,9,4\n');
});

// --- the made-up cafe ---

const read = name => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), 'utf8'));
const real = () => shape(...['stations', 'places', 'rides', 'drive-times'].map(read));

test('the made-up cafe is in the demo’s plan, and in no data file', () => {
  const data = real();
  assert.ok(!data.places.some(p => p.id === EXAMPLE_ID || p.example));
  for (const [arrive, depart] of [[930, 1160], [560, 1160]]) {
    const plan = suggestPlan({ station: 'liwa', date: '2026-12-19', arrive, depart, people: 4, backBefore: 30 }, withExample(data).plan);
    assert.ok(plan.order.includes(EXAMPLE_ID), plan.order.join());
  }
  assert.ok(!data.places.some(p => p.example), 'the real data is left alone');
  assert.ok(!Object.keys(data.drives.minutes).some(pair => pair.includes(EXAMPLE_ID)));
});
