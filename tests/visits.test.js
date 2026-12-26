import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { arrival, boardFor, boardSays, cafeDay, cafeNow, canReceive, cleanNote, countsFile, isVisit, makeVisit, newId, nextTrain, onTime, ownerSay,
  reachMinutes, sameVisit, sentEntry, todaysSays, trainArrived, trainsToday, withOwnerSays } from '../js/visits.js';
import { withExample, exampleCafe, EXAMPLE_ID } from '../js/example.js';
import { shape } from '../js/data.js';
import { suggestPlan, timePlan } from '../js/planner.js';
import { trip } from './fixtures/data.js';

const { good, alsoGood, bad, onTime: onTimeSamples } = JSON.parse(readFileSync(new URL('fixtures/visits.json', import.meta.url), 'utf8'));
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

test('still to come leaves out who is here and who is more than an hour late', () => {
  const visits = [visit({ key: 1, people: 12, expected: 939 }), visit({ key: 2, people: 4, expected: 1010 }), visit({ key: 3, people: 2, expected: 950, came: true })];
  assert.equal(boardFor(visits, { date: good.date, minutes: 1000 }).waiting, 4);
});

test('an empty board is still a board', () => {
  assert.deepEqual(boardFor([], { date: '2026-12-19', minutes: 940 }),
    { lines: [], expected: 0, came: 0, groups: 0, arrived: 0, onTime: 0, scanned: 0, demo: 0, waiting: 0, later: [] });
});

test('on time means within 20 minutes either side of the board’s time, the same rule as the server', () => {
  for (const [expected, cameAt, yes] of onTimeSamples) {
    assert.equal(onTime(visit({ expected, cameAt, came: true })), yes, `${expected} ${cameAt}`);
  }
  assert.equal(onTime(visit({ cameAt: 955, came: false })), false, 'an undone tap is not an arrival');
});

test('the running total counts groups that came, and groups on time, apart from people', () => {
  const visits = [
    visit({ key: 1, people: 4, came: true, cameAt: 960 }),
    visit({ key: 2, people: 2, came: true, cameAt: 1000 }), // 45 minutes late
    visit({ key: 3, people: 3, demo: true }),
  ];
  const board = boardFor(visits, { date: good.date, minutes: 1000 });
  assert.deepEqual([board.expected, board.came, board.groups, board.arrived, board.onTime, board.demo], [9, 6, 3, 2, 1, 1]);
});

test('two groups at the same time always keep the same order', () => {
  const a = visit({ key: 1 }), b = visit({ key: 2 });
  const clock = { date: good.date, minutes: 900 };
  assert.deepEqual(boardFor([a, b], clock).lines, boardFor([b, a], clock).lines);
});

test('the download has counts only, and drops straight into evidence/visits-days.csv', () => {
  const header = readFileSync(new URL('../evidence/visits-days.csv', import.meta.url), 'utf8'); // visits.py writes the same
  assert.equal(countsFile([]), header);
  assert.equal(countsFile([{ date: '2026-12-19', place: 'palm-cafe', expected: 3, people: 9, came: 4, arrived: 2, onTime: 1, onTimeFirst: 1, cancelled: 1, scanned: 1 }]),
    `${header}2026-12-19,palm-cafe,3,9,4,2,1,1,1,1\n`);
  // a day closed before we kept arrivals: blank, never 0
  assert.equal(countsFile([{ date: '2026-12-01', place: 'palm-cafe', expected: 5, people: 12, came: 6, arrived: null, onTime: null, onTimeFirst: null, cancelled: null }]),
    `${header}2026-12-01,palm-cafe,5,12,6,,,,,\n`);
});

// --- the owner's summary ---

test('every train today gets a row, even with nobody coming; people only come from taps', () => {
  const clock = { date: good.date, minutes: 940 };
  const rows = trainsToday([], clock, { arrivals: [560, 930, 1005, 1120], reach: 25 });
  assert.deepEqual(rows.map(r => [r.train, r.reachFrom, r.people, r.state]),
    [[560, 585, 0, 'in'], [930, 955, 0, 'in'], [1005, 1030, 0, 'next'], [1120, 1145, 0, 'later']]);
  assert.equal(trainsToday([], clock, { arrivals: [930] })[0].reachFrom, null, 'an unknown drive is never guessed');
  assert.deepEqual(trainsToday([], clock), [], 'no timetable today: no trains');
});

test('taps are grouped by train, with the time most of them are expected', () => {
  const visits = [
    visit({ key: 1, trainIn: 930, expected: 1030, people: 10 }),
    visit({ key: 2, trainIn: 930, expected: 960, people: 4, came: true }),
    visit({ key: 3, trainIn: 1005, expected: 1032, people: 2, demo: true }),
    visit({ key: 4, trainIn: 30, expected: 1470, people: 1 }),               // after midnight: still tonight, last
    visit({ key: 5, trainIn: 600, expected: 640, date: '2026-12-20' }),     // tomorrow: not today
  ];
  const rows = trainsToday(visits, { date: good.date, minutes: 900 }, { arrivals: [930, 1005], reach: 25 });
  assert.deepEqual(rows.map(r => [r.train, r.people, r.groups, r.came, r.around, r.demo, r.timetable]), [
    [930, 14, 2, 4, 1030, false, true],   // "15:30 train · 14 people · most around 17:10"
    [1005, 2, 1, 0, 1030, true, true],    // 17:12 rounds to 17:10
    [1470, 1, 1, 0, 1470, false, false],  // a train we have no timetable for still shows its people
  ]);
});

test('the time visitors could reach a place: out of the station, then the drive with our margin', () => {
  const data = withExample(real());
  assert.equal(reachMinutes(exampleCafe, data.drives), 15 + Math.ceil(8 * 1.25)); // made up, like the cafe: the stage and the slides say 15:55
  assert.equal(reachMinutes({ id: 'nowhere', nearestStation: 'liwa' }, data.drives), null);
});

test("the stage's example day reaches the cafe at 15:55, first: the speech and the slides say so", () => {
  const plan = suggestPlan({ station: 'liwa', date: '2026-12-26', arrive: 930, depart: 1160, people: 4, backBefore: 30 }, withExample(real()));
  assert.deepEqual([plan.stops[0].id, plan.stops[0].begin], [EXAMPLE_ID, 955]);
});

// --- audience mode ---

test('audience mode picks the next train today that fits, with a train home', () => {
  const data = withExample(real());
  const one = nextTrain(exampleCafe, data, { date: '2026-12-19', minutes: 926 }, 2);
  assert.deepEqual({ ...one.trip }, { station: 'liwa', date: '2026-12-19', arrive: 930, depart: 1160, people: 2, backBefore: 30 });
  assert.equal(one.begin, 955);
  const v = makeVisit({ id: good.id, place: EXAMPLE_ID, trip: one.trip, begin: one.begin, demo: true });
  assert.ok(isVisit(v));
  assert.deepEqual([v.expected, v.trainIn, v.trainHome, v.people], [955, 930, 1160, 2]);
  assert.equal(nextTrain(exampleCafe, data, { date: '2026-12-19', minutes: 931 }, 2).trip.arrive, 1005); // the 15:30 has gone
  assert.equal(nextTrain(exampleCafe, data, { date: '2026-12-19', minutes: 1200 }, 2), null);          // no train left today
  assert.equal(nextTrain(exampleCafe, data, { date: '2027-06-01', minutes: 600 }, 2), null);           // no timetable that day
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

// ---------- what owners say about today ----------

const owner = JSON.parse(readFileSync(new URL('fixtures/owner-says.json', import.meta.url), 'utf8'));

test('an owner may say open, busy or closed, with a short plain line, and nothing else', () => {
  for (const body of owner.good) assert.ok(ownerSay(body), JSON.stringify(body));
  for (const body of owner.bad) assert.equal(ownerSay(body), null, JSON.stringify(body));
  for (const odd of [null, undefined, [], '', 5, 'open']) assert.equal(ownerSay(odd), null);
  assert.deepEqual(ownerSay({ status: 'busy' }), { status: 'busy', note: '' });
});

test('the owner’s line is cleaned exactly as the server cleans it', () => {
  for (const [typed, shown] of owner.notes) assert.equal(cleanNote(typed), shown, JSON.stringify(typed));
});

test('a phone keeps only today’s well-formed statuses: yesterday’s is no status', () => {
  const at = Date.UTC(2026, 11, 19, 11, 0); // 15:00 in the UAE on the 19th
  const night = Date.UTC(2026, 11, 19, 23, 59); // 03:59 on the 20th: still the 19th's cafe day
  const heard = {
    'palm-cafe': { status: 'closed', note: ' Back\ntomorrow ', at },
    'late-cafe': { status: 'busy', note: '', at: night },
    'old-cafe': { status: 'closed', note: '', at: at - 24 * 3600000 },
    'odd-cafe': { status: 'shut', note: '', at },
    'no-time': { status: 'open', note: '' },
    'Bad Id': { status: 'open', note: '', at },
    'long-cafe': { status: 'open', note: 'x'.repeat(81), at },
  };
  assert.deepEqual(todaysSays(heard, '2026-12-19'), {
    'palm-cafe': { status: 'closed', note: 'Back tomorrow', at },
    'late-cafe': { status: 'busy', note: '', at: night },
  });
  assert.deepEqual(todaysSays(heard, '2026-12-20'), {});
  for (const odd of [null, undefined, 'x', 5]) assert.deepEqual(todaysSays(odd, '2026-12-19'), {});
});

test('"Closed today" takes a place out of today’s suggestions, and a day that has it says so', () => {
  const real = withExample(shape(...['stations', 'places', 'rides', 'drive-times'].map(name =>
    JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), 'utf8'))))).plan;
  const day = { station: 'liwa', date: '2026-12-19', arrive: 930, depart: 1160, people: 4, backBefore: 30 };
  assert.ok(suggestPlan(day, real).order.includes(EXAMPLE_ID));
  const at = Date.UTC(2026, 11, 19, 11, 0);
  for (const status of ['open', 'busy']) assert.equal(withOwnerSays(real, { [EXAMPLE_ID]: { status, note: '', at } }, day.date), real);
  const shut = withOwnerSays(real, { [EXAMPLE_ID]: { status: 'closed', note: '', at } }, day.date);
  assert.notEqual(shut, real);
  assert.ok(!suggestPlan(day, shut).order.includes(EXAMPLE_ID));
  assert.deepEqual(timePlan(day, [EXAMPLE_ID], shut).problems, [{ type: 'closed', id: EXAMPLE_ID }]);
  // only for that day: tomorrow it is open again, and the data itself is never changed
  assert.ok(timePlan({ ...day, date: '2026-12-20' }, [EXAMPLE_ID], shut).ok);
  assert.equal(real.places.find(p => p.id === EXAMPLE_ID).closedOn, undefined);
});
