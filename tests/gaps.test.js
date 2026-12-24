// The gap map (js/gaps.js): first its rules on a tiny made-up world, then on our real data.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as g from '../js/gaps.js';
import { RULES } from '../js/rules.js';
import { toMinutes } from '../js/time.js';
import { everyDay } from './fixtures/data.js';
import { buildEvidence, readData, FILES } from '../scripts/gaps.js';

// ---------- a tiny made-up world ----------
// One station. Trains in at 09:00 and home at 20:00 on Thu 17 and Fri 18 Dec.
// "Desert": a dune 40 min away, and a festival there that opens at 16:00, only on Friday.
// "Town": a cafe, a shop and an unchecked fort, 5 min away.
const THU = '2026-12-17', FRI = '2026-12-18';
const spot = (id, kind, town, extra = {}) => ({
  id, kind, town, name: { en: id, ar: id }, nearestStation: 'st', status: 'open', minutes: 30, hours: everyDay([['08:00', '22:00']]), ...extra,
});
function world(change = x => x) {
  const desert = ['dune', 'fest', 'truck'], town = ['cafe', 'shop', 'fort', 'shed'];
  const minutes = {};
  for (const id of desert) minutes[`st|${id}`] = 40;
  for (const id of town) minutes[`st|${id}`] = 5;
  for (const a of desert) for (const b of town) minutes[`${a}|${b}`] = 40;
  for (const [a, b] of [['dune', 'fest'], ['dune', 'truck'], ['fest', 'truck']]) minutes[`${a}|${b}`] = 0;
  for (const [a, b] of [['cafe', 'shop'], ['cafe', 'fort'], ['shop', 'fort'], ['cafe', 'shed'], ['shop', 'shed'], ['fort', 'shed']]) minutes[`${a}|${b}`] = 2;
  const places = [
    spot('dune', 'dunes', 'Desert', { hours: null }),
    spot('fest', 'festival', 'Desert', { hours: everyDay([['16:00', '24:00']]), validFrom: FRI, validTo: FRI }),
    spot('cafe', 'cafe', 'Town'),
    spot('shop', 'shop', 'Town', { hours: everyDay([['09:00', '21:00']]) }),
    spot('fort', 'fort', 'Town', { status: 'check', hours: null }),
  ];
  const drives = { safetyFactor: 1, minutes };
  const trains = [
    { id: 'in', fromStation: 'far', toStation: 'st', departs: '07:00', arrives: '09:00', validFrom: THU, validTo: FRI, timetable: 'test' },
    { id: 'home', fromStation: 'st', toStation: 'far', departs: '20:00', arrives: '22:00', validFrom: THU, validTo: FRI, timetable: 'test' },
  ];
  const data = { places, drives, trains, stations: [{ id: 'st', status: 'open', name: { en: 'St' } }] };
  change(data);
  return { ...data, plan: { places: data.places, drives: data.drives } };
}
const at = text => toMinutes(text);

describe('the gap map on a made-up world', () => {
  test('"nearby" is half the extra driving the planner accepts, there and back', () => {
    assert.equal(g.NEAR, Math.floor(RULES.extraDrive / 2));
  });

  test('a train window is one date and one pair of trains, with the planner\'s free time', () => {
    const windows = g.trainWindows(world());
    assert.deepEqual(windows.map(w => [w.date, w.dayType]), [[THU, 'sunThu'], [FRI, 'friSat']]);
    assert.equal(windows[0].from, at('09:00') + RULES.leaveStation);
    assert.equal(windows[0].to, at('20:00') - RULES.backBefore);
    assert.deepEqual(g.seasonDates(world().trains), [THU, FRI]);
  });

  test('open means published hours, festival dates and daylight; unchecked means "maybe", never open', () => {
    const data = world(), byId = new Map(data.places.map(p => [p.id, p]));
    const state = (id, date, time) => g.placeState(byId.get(id), date, at(time), 'st', data.drives);
    assert.equal(state('fest', THU, '17:00'), 'closed', 'not its date');
    assert.equal(state('fest', FRI, '15:30'), 'closed', 'opens at 16:00, after this half hour');
    assert.equal(state('fest', FRI, '16:00'), 'open');
    assert.equal(state('dune', THU, '17:30'), 'open', 'light until 17:40');
    assert.equal(state('dune', THU, '18:00'), 'closed', 'dark');
    assert.equal(state('fort', THU, '12:00'), 'open', 'a fort has no door: the planner may suggest it in daylight');
    const shed = spot('shed', 'cafe', 'Town', { status: 'check' });
    assert.equal(g.placeState(shed, THU, at('12:00'), 'st', data.drives), 'maybe', 'not checked');
    assert.equal(g.placeState({ ...shed, status: 'open', hours: null }, THU, at('12:00'), 'st', data.drives), 'maybe', 'no hours');
  });

  test('no food near the dune until the festival opens: one row for food and shops, counted in train windows', () => {
    const map = g.gapMap(world());
    const [row] = map.top;
    assert.equal(row.area, 'desert');
    assert.deepEqual(row.needs, ['food', 'shop'], 'the festival is food and a market, so both are missing together');
    // 09:15 off the train + 40 min drive = 09:55, so the first whole half hour there is 10:00
    assert.deepEqual([row.start, row.end], [at('10:00'), at('16:00')]);
    assert.equal(row.windows, 2, 'Thursday and Friday: two train windows, not two people');
    assert.deepEqual(row.days.dates, [THU, FRI]);
    // On Thursday there is no festival at all, so it runs all evening, and after dark there is nothing at all.
    // The same chance seen again: folded in, not new rows.
    assert.deepEqual(row.related.map(r => [r.needs, r.start, r.end, r.windows]),
      [[['food', 'shop'], at('10:00'), at('18:30'), 1], [['nothing'], at('18:00'), at('18:30'), 1]]);
    assert.equal(map.top.length, 1);
  });

  test('nothing to do after dark is its own list, and the half hour with the sunset still counts as light', () => {
    const { todo } = g.gapMap(world());
    const town = todo.find(r => r.area === 'town');
    assert.deepEqual([town.start, town.end, town.windows], [at('18:00'), at('19:00'), 2]);
  });

  test('a gap one unchecked place could fill says so, and comes after the gaps we are sure of', () => {
    const map = g.gapMap(world(d => d.places.push(spot('truck', 'souq', 'Desert', { status: 'check', hours: everyDay([['09:00', '02:00']]) }))));
    const desert = map.top.find(r => r.area === 'desert');
    assert.equal(desert.dependsOnUnchecked, true);
    assert.deepEqual(desert.maybe, ['truck']);
    const firstUnsure = map.gaps.findIndex(x => x.dependsOnUnchecked);
    assert.ok(map.gaps.slice(firstUnsure).every(x => x.dependsOnUnchecked), 'sure gaps first');
    assert.equal(map.todo.find(r => r.area === 'town').dependsOnUnchecked, false);
  });

  test('the nearest open place says how far "nearby" would have to stretch', () => {
    const { top } = g.gapMap(world());
    assert.deepEqual(top[0].nearest, { id: 'cafe', minutes: 40 });
  });

  test('Sun–Thu and Fri–Sat only "differ" when the open hours do, not when the number of days does', () => {
    assert.equal(g.gapMap(world()).dayTypesDiffer, true, 'the festival is only on the Friday');
    const both = world(d => { d.places[1] = { ...d.places[1], validFrom: THU }; });
    assert.equal(g.gapMap(both).dayTypesDiffer, false);
  });

  test('a day type can be looked at alone', () => {
    const map = g.gapMap(world(), { dayType: 'friSat' });
    assert.equal(map.windows.total, 1);
    assert.deepEqual(map.top[0].days.dates, [FRI]);
  });

  test('the same data always gives the same answer', () => {
    assert.deepEqual(g.gapMap(world()), g.gapMap(world()));
  });
});

// ---------- our real data ----------

describe('the gap map on our real data', () => {
  const data = readData();
  const map = g.gapMap(data);
  const desertFood = map.top.find(r => r.area === 'liwa-desert' && r.needs.includes('food'));

  test('the long day: no food near Tal Moreeb at lunch, for every window on the morning train (09:20, or 08:55 on Mondays)', () => {
    assert.ok(desertFood, 'found');
    assert.ok(desertFood.start <= at('12:00') && desertFood.end >= at('14:30'), 'covers lunch');
    assert.ok(desertFood.end <= at('16:00'), 'Liwa Village opens at 16:00');
    assert.deepEqual([...new Set(desertFood.pairs.map(p => p.arrive))].sort((x, y) => x - y), [at('08:55'), at('09:20')]);
    const morning = g.trainWindows(data).filter(w => w.station === 'liwa' && [at('08:55'), at('09:20')].includes(w.arrive));
    assert.equal(desertFood.windows, morning.length, 'every morning window on every date');
  });

  test('...and our own planner agrees: lunch is in town, before the dunes, and the desert feeds nobody until the Village opens', () => {
    const day = g.plannerDays(data, '2026-12-12').find(d => d.station === 'liwa' && d.arrive === at('09:20') && d.depart === at('21:20'));
    const ids = day.stops.map(s => s.id), cafe = day.stops[ids.indexOf('almaha-cafe')], dunes = day.stops[ids.indexOf('tal-moreeb')];
    assert.ok(cafe.begin <= at('12:00') && cafe.leave >= at('12:15') && cafe.leave < dunes.begin);
    assert.ok(dunes.leave - dunes.begin > 120, 'a long afternoon at the dunes');
    assert.deepEqual([day.stops.at(-1).id, day.stops.at(-1).begin], ['liwa-village', at('16:00')]);
    assert.ok(day.idle > 120, `${day.idle} minutes to fill before it opens`);
  });

  test('the Liwa Walk food trucks are not checked, so that gap is marked as depending on them', () => {
    assert.equal(desertFood.dependsOnUnchecked, true);
    assert.ok(desertFood.maybe.includes('liwa-walk'));
    const firstUnsure = map.top.findIndex(r => r.dependsOnUnchecked);
    assert.ok(firstUnsure === -1 || map.top.slice(firstUnsure).every(r => r.dependsOnUnchecked));
  });

  test('a shop that may be open until midnight is named on the late gap, and never reaches the planner', () => {
    const late = map.top.find(r => r.area === 'mezaira-a-liwa' && r.needs.includes('shop'));
    assert.deepEqual([late.start, late.end, late.dependsOnUnchecked, late.maybe], [at('22:00'), 24 * 60, true, ['spar-liwa']]);
    assert.ok(!data.plan.places.some(p => p.id === 'spar-liwa'));
  });

  test('the edge days: no Village on 10 Dec and 3 Jan, and no 00:55 train on the night of 3 Jan', () => {
    const allEvening = desertFood.related.find(r => r.end > at('16:00'));
    assert.ok(allEvening, 'without the Village, the gap runs into the evening');
    const evening = map.gaps.find(x => x.area === 'liwa-desert' && x.need === 'food' && x.end === allEvening.end);
    assert.ok(evening.days.dates.includes('2026-12-10') && evening.days.dates.includes('2027-01-03'));
    assert.ok(!evening.days.dates.some(d => d >= '2026-12-11' && d <= '2027-01-02'), 'never on a Village day');
    assert.ok(!g.trainWindows(data).some(w => w.date === '2027-01-03' && w.depart === 1440 + 55));
  });

  test('counts are train windows, and no row counts more windows than exist', () => {
    const total = map.windows.total;
    assert.equal(total, g.trainWindows(data).length);
    for (const r of map.gaps) {
      assert.ok(r.windows <= total, r.id);
      assert.equal(r.pairs.reduce((n, p) => n + p.n, 0), r.windows, `${r.id}: trains add up`);
    }
  });

  test('the dead hours are food, drinks and shops only; things to do have their own list', () => {
    assert.ok(map.top.every(r => r.needs.every(n => g.STALL.includes(n))));
    assert.ok(map.todo.every(r => r.needs.every(n => n === 'do')));
  });

  test('Sun–Thu and Fri–Sat have the same dead hours in our data, so the page needs no day filter', () => {
    assert.equal(map.dayTypesDiffer, false);
  });
});

// ---------- the committed evidence can never go stale ----------

test('evidence/gaps.md and evidence/gaps.json match a fresh run (run "npm run gaps" if this fails)', () => {
  const fresh = buildEvidence();
  for (const [kind, file] of Object.entries(FILES)) {
    assert.equal(readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'), fresh[kind], `${file} is out of date`);
  }
});

test('the claim 2 log has its columns, and every real row starts with its date', () => {
  const lines = readFileSync(new URL('../evidence/gap-check.csv', import.meta.url), 'utf8').trim().split('\n');
  assert.equal(lines[0], 'date,who,area,named_before_shown,top3_named,matched,notes');
  assert.ok(lines.slice(1).every(l => l.startsWith('#') || /^2026-12-\d\d,|^2027-\d\d-\d\d,/.test(l)), 'an example (#) or a dated row');
});

// ---------- the words on a card: the days line and a next step ----------

test('the days line leaves out a part that is zero, so it never reads "0 Fri–Sat"', () => {
  assert.deepEqual(g.daySplit({ sunThu: 16, friSat: 8 }), [{ key: 'sunThuDays', n: 16 }, { key: 'friSatDays', n: 8 }]);
  assert.deepEqual(g.daySplit({ sunThu: 5, friSat: 0 }), [{ key: 'allSunThu' }]);
  assert.deepEqual(g.daySplit({ sunThu: 0, friSat: 3 }), [{ key: 'allFriSat' }]);
  assert.deepEqual(g.daySplit({ friSat: 2 }), [{ key: 'allFriSat' }], 'a missing count is zero');
  assert.deepEqual(g.daySplit({}), []);
});

test('a next step fits the kind of gap, names the unchecked places to check, and invents no permits', async () => {
  const { WORDS } = await import('../js/words.js');
  const step = g.nextStep({ needs: ['food', 'shop'], maybe: ['zorba-snacks'] });
  assert.equal(step.idea, 'do.food');
  assert.deepEqual(step.check, { key: 'checkFirst', places: ['zorba-snacks'] });
  assert.equal(g.nextStep({ need: 'shop', maybe: [] }).check.key, 'checkLook', 'nothing unchecked: go and look');
  for (const need of g.NEEDS) for (const lang of ['en', 'ar']) assert.ok(WORDS[lang].gaps.do[need], `${lang} ${need}`);
  // generic on purpose: no fee, no number, no named permit
  for (const lang of ['en', 'ar']) assert.doesNotMatch(WORDS[lang].gaps.talkTo, /\d|Dh|درهم/);
});
