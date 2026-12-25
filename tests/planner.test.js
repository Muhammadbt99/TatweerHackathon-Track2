import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RULES, daylightOn } from '../js/rules.js';
import * as p from '../js/planner.js';
import { data, trip, place, everyDay } from './fixtures/data.js';

const ids = plan => plan?.stops.map(s => s.id);

test('drive times get the safety margin, round up, and work both ways', () => {
  const { drives } = data();
  assert.equal(p.driveMinutes(drives, 'st', 'farm'), 12);
  assert.equal(p.driveMinutes(drives, 'farm', 'st'), 12);
  assert.equal(p.driveMinutes(drives, 'farm', 'dune'), 24);
  assert.equal(p.driveMinutes(drives, 'farm', 'farm'), 0);
});

test('a drive time we do not have is never invented', () => {
  assert.equal(p.driveMinutes(data().drives, 'st', 'moon'), null);
});

test('a plan adds up every minute', () => {
  const plan = p.timePlan(trip(), ['farm', 'cafe'], data());
  // 620 arrive + 15 out + 12 drive = 647, 30 min there, 6 drive, 30 min, 18 back
  assert.deepEqual(plan.stops.map(s => [s.arrive, s.leave]), [[647, 677], [683, 713]]);
  assert.equal(plan.back, 731);
  assert.equal(plan.leaveBy, 830 - 30 - 18);
  assert.equal(plan.spare, 800 - 731);
  assert.equal(plan.driving, 12 + 6 + 18);
  assert.ok(plan.ok);
});

test('you are always back before the train by the safe margin', () => {
  for (let depart = 640; depart < 1200; depart += 7) {
    const plan = p.suggestPlan(trip({ depart }), data());
    if (plan) {
      assert.ok(plan.back <= depart - RULES.backBefore, `depart ${depart}`);
      assert.ok(plan.leaveBy >= plan.stops.at(-1).leave, `depart ${depart}`);
    }
  }
});

test('the safe margin can be raised but never lowered', () => {
  assert.equal(p.mustBeBack(trip({ backBefore: 60 })), 770);
  assert.equal(p.mustBeBack(trip({ backBefore: 5 })), 800);
  assert.equal(p.mustBeBack(trip({ backBefore: undefined })), 800);
});

test('an unknown drive time stops a plan instead of guessing', () => {
  const d = data();
  d.places.push(place('far'));
  const plan = p.timePlan(trip(), ['far'], d);
  assert.equal(plan.ok, false);
  assert.deepEqual(plan.problems[0], { type: 'unknownDrive', id: 'far' });
  assert.ok(!ids(p.suggestPlan(trip(), d)).includes('far'));
});

test('a missing drive between two places only rules out that order', () => {
  const d = data();
  delete d.drives.minutes['farm|cafe'];
  assert.equal(p.timePlan(trip(), ['farm', 'cafe'], d).ok, false);
  assert.equal(p.timePlan(trip({ depart: 1000 }), ['farm', 'fort', 'cafe'], d).ok, true);
});

// --- opening hours ---

test('we wait up to 15 minutes for a place to open, not longer', () => {
  const shop = place('x', { hours: everyDay([['09:00', '12:00']]) });
  assert.equal(p.visitStart(shop, '2026-12-12', 530), 540);
  assert.equal(p.visitStart(shop, '2026-12-12', 520), null);
});

test('a visit must finish before closing time', () => {
  const shop = place('x', { hours: everyDay([['09:00', '12:00']]) });
  assert.equal(p.visitStart(shop, '2026-12-12', 690), 690);
  assert.equal(p.visitStart(shop, '2026-12-12', 691), null);
});

test('hours follow the weekday', () => {
  const shop = place('x', { hours: { ...everyDay([['09:00', '17:00']]), fri: [] } });
  assert.equal(p.visitStart(shop, '2026-12-11', 600), null); // Friday
  assert.equal(p.visitStart(shop, '2026-12-12', 600), 600);  // Saturday
});

test('a lunch break counts as closed', () => {
  const shop = place('x', { hours: everyDay([['09:00', '13:00'], ['16:00', '22:00']]) });
  assert.equal(p.visitStart(shop, '2026-12-12', 800), null);
  assert.equal(p.visitStart(shop, '2026-12-12', 955), 960);
});

test('a place open past midnight is still open at one in the morning', () => {
  const cafe = place('x', { hours: everyDay([['18:00', '02:00']]) });
  assert.equal(p.visitStart(cafe, '2026-12-12', 1500), 1500); // 01:00 the next day
  assert.equal(p.visitStart(cafe, '2026-12-12', 60), 60);     // 01:00 the same day
  assert.equal(p.visitStart(cafe, '2026-12-12', 120), null);
});

test('open all day means open, right through midnight', () => {
  const cafe = place('x', { hours: everyDay([['00:00', '24:00']]) });
  assert.equal(p.visitStart(cafe, '2026-12-12', 1430), 1430);
});

test('unknown hours are allowed but flagged; closed places never are', () => {
  const unknown = place('x', { hours: null });
  assert.equal(p.visitStart(unknown, '2026-12-12', 600), 600);
  assert.ok(p.needsCheck(unknown));
  assert.ok(p.needsCheck(place('y', { status: 'check' })));
  assert.ok(!p.needsCheck(place('y', { kind: 'dunes', hours: null })));
  assert.equal(p.visitStart(place('z', { status: 'closed' }), '2026-12-12', 600), null);
});

// --- suggesting ---

test('the suggestion visits local places first', () => {
  const plan = p.suggestPlan(trip(), data());
  assert.ok(ids(plan).includes('farm') && ids(plan).includes('cafe'));
});

test('a closed or uncertain place is never suggested', () => {
  const d = data();
  d.places[0].status = 'closed';
  d.places[1].status = 'check';
  const got = ids(p.suggestPlan(trip(), d));
  assert.ok(!got.includes('farm') && !got.includes('cafe'));
});

test('one of each kind beats three of the same', () => {
  const d = data();
  d.places.push(place('cafe2', { kind: 'cafe', localOwned: null }));
  d.drives.minutes['st|cafe2'] = 12;
  for (const x of ['farm', 'cafe', 'dune', 'fort']) d.drives.minutes[`cafe2|${x}`] = 12;
  const kinds = p.suggestPlan(trip(), d).stops.map(s => d.places.find(x => x.id === s.id).kind);
  assert.equal(new Set(kinds).size, kinds.length);
});

test('forts and dunes are only suggested in daylight', () => {
  const evening = trip({ arrive: 1080, depart: 1260 }); // 18:00 to 21:00
  assert.ok(!ids(p.suggestPlan(evening, data())).includes('fort'));
  assert.ok(ids(p.suggestPlan(trip(), data())).includes('fort'));
});

test('a fort we should double-check can be suggested, a farm we should double-check cannot', () => {
  const d = data();
  d.places[0].status = 'check';
  d.places[3].status = 'check';
  const day = { ...trip(), arrive: 540, depart: 1140 }, got = ids(p.suggestPlan(day, d));
  assert.ok(got.includes('fort') && !got.includes('farm'));
  const short = { ...trip(), arrive: 780, depart: 1070 };
  assert.ok(!ids(p.suggestPlan(short, d)).includes('fort'), 'it may be locked: not on a short visit');
  assert.ok(p.tryPlace(short, [], 'fort', d).fits, 'but you may add it');
});

test('nothing near another station is suggested, but you may still add it', () => {
  const d = data();
  d.places[0].nearestStation = 'elsewhere';
  assert.ok(!ids(p.suggestPlan(trip(), d)).includes('farm'));
  assert.ok(p.tryPlace(trip(), ['cafe'], 'farm', d).fits);
});

test('the festival is only there while the festival is on', () => {
  const festival = place('party', { kind: 'festival', validFrom: '2026-12-11', validTo: '2027-01-02' });
  assert.equal(p.visitStart(festival, '2026-12-12', 1000), 1000);
  assert.equal(p.visitStart(festival, '2026-12-10', 1000), null);
  assert.equal(p.visitStart(festival, '2027-01-03', 1000), null);
});

test('a visit over lunch includes somewhere to eat at lunchtime', () => {
  const d = data();
  d.places[1].localOwned = false; // even when the cafe is not local
  const plan = p.suggestPlan(trip({ depart: 960 }), d);
  const cafe = plan.stops.find(s => s.id === 'cafe');
  assert.ok(cafe && cafe.leave > 720 && cafe.begin < 870);
});

test('mealtimes are noticed only when you are really there for them', () => {
  assert.equal(p.mealsNeeded(trip()).length, 1);
  assert.equal(p.mealsNeeded(trip({ arrive: 560, depart: 740 })).length, 0);
  assert.equal(p.mealsNeeded(trip({ arrive: 560, depart: 1160 })).length, 1);
  assert.equal(p.mealsNeeded(trip({ arrive: 560, depart: 1280 })).length, 2);
});

test('never more than four places, even with all day', () => {
  const d = data();
  d.places.push(place('farm2'));
  d.drives.minutes['st|farm2'] = 4;
  for (const x of ['farm', 'cafe', 'dune', 'fort']) d.drives.minutes[`farm2|${x}`] = 6;
  assert.equal(ids(p.suggestPlan(trip({ depart: 1260 }), d)).length, 4);
});

test('the same question always gets the same answer', () => {
  const first = ids(p.suggestPlan(trip(), data()));
  const shuffled = data();
  shuffled.places.reverse();
  assert.deepEqual(ids(p.suggestPlan(trip(), shuffled)), first);
});

test('too short for anything gives no plan rather than a bad one', () => {
  assert.equal(p.suggestPlan(trip({ depart: 660 }), data()), null);
});

test('on a long day you stay longer, and the spare time is not hidden', () => {
  const allDay = trip({ arrive: 560, depart: 1160 }), order = ['farm', 'fort', 'cafe'];
  const quick = p.timePlan(allDay, order, data()), comfy = p.comfyPlan(allDay, order, data());
  assert.ok(comfy.ok && comfy.back > quick.back);
  assert.ok(comfy.spare >= RULES.keepSpare);
  assert.equal(comfy.stops[0].leave - comfy.stops[0].begin, 45);
  assert.equal(comfy.leaveBy, quick.leaveBy);
});

test('on a short day nothing is stretched', () => {
  assert.deepEqual(p.comfyPlan(trip(), ['farm', 'cafe'], data()), p.timePlan(trip(), ['farm', 'cafe'], data()));
});

test('staying longer never runs past closing time', () => {
  const d = data();
  d.places[1].hours = everyDay([['09:00', '11:15']]);
  const plan = p.comfyPlan(trip({ arrive: 560, depart: 1160 }), ['farm', 'cafe'], d);
  assert.ok(plan.ok && plan.stops[1].leave <= 675);
});

test('a last train after midnight works', () => {
  const plan = p.suggestPlan(trip({ arrive: 1120, depart: 1440 + 55 }), data());
  assert.ok(plan.ok && plan.back <= 1440 + 25);
  assert.ok(plan.stops.every(s => s.id === 'dune' || s.leave <= 1320), 'nothing after closing time');
});

// --- changing ---

test('adding a place finds the best spot for it', () => {
  const got = p.tryPlace(trip({ depart: 900 }), ['farm'], 'cafe', data());
  assert.ok(got.fits && got.order.length === 2);
});

test('a place that does not fit says how many minutes are missing', () => {
  const got = p.tryPlace(trip({ depart: 780 }), ['farm', 'cafe'], 'dune', data());
  assert.equal(got.fits, false);
  assert.equal(got.reason.type, 'noTime');
  assert.ok(got.reason.short > 0);
  // and it says both sides of the swap, so "4 min short" never sits beside "51 min to spare"
  assert.ok(got.reason.extra > 0);
  assert.equal(typeof got.reason.spare, 'number');
});

test('a place that is closed says so', () => {
  const d = data();
  d.places[1].hours = everyDay([['18:00', '23:00']]);
  assert.equal(p.tryPlace(trip(), ['farm'], 'cafe', d).reason.type, 'closed');
});

test('a seventh place is refused', () => {
  assert.equal(p.tryPlace(trip(), ['a', 'b', 'c', 'd', 'e', 'f'], 'x', data()).reason.type, 'full');
});

test('swapping keeps the other places where they are', () => {
  assert.deepEqual(p.tryPlace(trip({ depart: 900 }), ['farm', 'cafe'], 'fort', data(), 0).order, ['fort', 'cafe']);
});

test('when a plan is too long we drop as few places as possible', () => {
  const tight = trip({ depart: 780 });
  assert.equal(p.timePlan(tight, ['farm', 'cafe', 'dune'], data()).ok, false);
  const fixed = p.bestSubset(tight, ['farm', 'cafe', 'dune'], data());
  assert.deepEqual(fixed.order, ['farm', 'cafe']);
  assert.deepEqual(fixed.dropped, ['dune']);
});

test('re-planning can start from where you are now', () => {
  const plan = p.timePlan(trip(), ['cafe'], data(), { id: 'farm', at: 700 });
  assert.deepEqual([plan.stops[0].arrive, plan.stops[0].leave], [706, 736]);
});

test('if there is no way back in time, we say so', () => {
  assert.equal(p.bestSubset(trip(), [], data(), { id: 'dune', at: 790 }), null);
});

// --- places that open later (found in testing: the festival showed as "closed" on a morning train) ---

test('a place that opens later is not "closed": you stay longer at the place before', () => {
  const d = data();
  d.places[1].hours = everyDay([['16:00', '23:00']]); // the cafe opens at 16:00
  const plan = p.timePlan(trip({ depart: 1260 }), ['farm', 'cafe'], d);
  assert.ok(plan.ok);
  const [farm, cafe] = plan.stops;
  assert.equal(cafe.begin, 960);
  assert.equal(cafe.arrive, 960, 'nobody stands at a closed door');
  assert.equal(farm.leave, 960 - 6, 'you set off from the farm just in time');
  assert.ok(p.tryPlace(trip({ depart: 1260 }), ['farm'], 'cafe', d).fits);
});

test('when the first place opens later, you leave the station later', () => {
  const d = data();
  d.places[1].hours = everyDay([['16:00', '23:00']]);
  const plan = p.timePlan(trip({ depart: 1260 }), ['cafe'], d);
  assert.equal(plan.start, 960 - 18);
  assert.equal(plan.stops[0].begin, 960);
});

test('a fort or dune is never planned across midnight', () => {
  const d = data();
  d.places[3].hours = null; // the fort: any time
  const plan = p.suggestPlan(trip({ arrive: 1400, depart: 2000 }), d); // 23:20, home the next morning
  assert.ok(!ids(plan ?? { stops: [] }).includes('fort'));
});

test('in its season, the festival comes before a local farm', () => {
  const d = data();
  d.places.push(place('fest', { kind: 'festival', localOwned: false, minutes: 120, hours: everyDay([['16:00', '24:00']]) }));
  Object.assign(d.drives.minutes, { 'st|fest': 30, 'farm|fest': 30, 'cafe|fest': 30, 'dune|fest': 30, 'fort|fest': 30 });
  assert.ok(ids(p.suggestPlan(trip({ depart: 1320 }), d)).includes('fest'));
});

test('the latest you can stay: closing time, or dusk for forts and dunes', () => {
  const d = data();
  assert.equal(p.latestLeave(d.places[0], '2026-12-12', 700), 1320); // the farm closes at 22:00
  assert.equal(p.latestLeave(d.places[3], '2026-12-12', 700), 1060); // the fort: 17:40
  assert.equal(p.latestLeave(d.places[2], '2026-12-12', 700), Infinity); // the dune: no hours, not a "sight"
});

// --- dusk can change with the date (17:40 is not checked yet, so every month uses it for now) ---

test('dusk is the same every month until someone adds a checked time', () => {
  assert.deepEqual(daylightOn('2026-12-19'), RULES.daylight);
  assert.deepEqual(daylightOn('2027-06-01'), RULES.daylight);
});

test('a month with its own dusk moves when forts and dunes must end', () => {
  const d = data();
  RULES.daylightByMonth['01'] = ['07:00', '18:00'];
  try {
    assert.equal(p.latestLeave(d.places[3], '2027-01-02', 700), 1080); // the fort, January
    assert.equal(p.latestLeave(d.places[3], '2026-12-12', 700), 1060); // still 17:40 in December
    assert.equal(p.latestLeave(d.places[3], '2026-12-31', 1440 + 700), 1440 + 1080, 'the next morning is already January');
    const lateFort = trip({ date: '2027-01-02', arrive: 1000, depart: 1260 }); // 16:40 to 21:00
    assert.ok(ids(p.suggestPlan(lateFort, d)).includes('fort'));
  } finally {
    delete RULES.daylightByMonth['01'];
  }
  assert.ok(!ids(p.suggestPlan(trip({ date: '2027-01-02', arrive: 1000, depart: 1260 }), data())).includes('fort'));
});

// --- a meal, or less waiting, is not worth any amount of driving ---

// The only cafe is far away, so lunch costs a long drive. (It is not local: we never give up a local place.)
const farCafe = () => {
  const d = data();
  d.places[1].localOwned = false;
  for (const key of Object.keys(d.drives.minutes)) if (key.includes('cafe')) d.drives.minutes[key] = 60;
  return d;
};

test('lunch that costs a long drive is offered, not forced', () => {
  const lunchtime = trip({ arrive: 660, depart: 900 }); // 11:00 to 15:00
  const { plan, other } = p.choosePlans(lunchtime, farCafe());
  assert.ok(!plan.order.includes('cafe'), plan.order.join());
  assert.ok(other.order.includes('cafe'));
  assert.ok(other.driving - plan.driving > RULES.extraDrive);
  const busy = p.busierDay(lunchtime, farCafe());
  assert.deepEqual([busy.meal, busy.at, busy.extra], ['lunch', 'cafe', other.driving - plan.driving]);
  assert.deepEqual(p.suggestPlan(lunchtime, farCafe()).order, plan.order);
});

test('lunch close by is simply planned', () => {
  const lunchtime = trip({ arrive: 660, depart: 900 });
  const { plan, other } = p.choosePlans(lunchtime, data());
  assert.ok(plan.order.includes('cafe'));
  assert.equal(other, null);
  assert.equal(p.busierDay(lunchtime, data()), null);
});

// --- which train should I buy? ---

const timetable = [
  { fromStation: 'x', toStation: 'st', arrives: '09:20' },
  { fromStation: 'x', toStation: 'st', arrives: '15:30' },
  { fromStation: 'x', toStation: 'st', arrives: '18:40', validTo: '2026-12-11' },
  { fromStation: 'st', toStation: 'x', departs: '09:40' },
  { fromStation: 'st', toStation: 'x', departs: '19:20' },
  { fromStation: 'st', toStation: 'x', departs: '21:20' },
  { fromStation: 'st', toStation: 'x', departs: '00:55', validTo: '2026-12-13' },
];

test('train pairs are day trips: home the same evening or just after midnight', () => {
  assert.deepEqual(p.timetable(timetable, 'st', '2026-12-12'), { arrive: [560, 930], home: [580, 1160, 1280, 1495] });
  const pairs = p.trainPairs(timetable, 'st', '2026-12-12').map(x => `${x.arrive}-${x.depart}`);
  assert.deepEqual(pairs, ['560-1160', '560-1280', '560-1495', '930-1160', '930-1280', '930-1495']);
  // 09:20 to 09:40 is too short, and 15:30 to 09:40 the next morning is not a day out
  assert.ok(!pairs.includes('560-580') && !pairs.some(x => x.endsWith('-580')));
});

test('a train after midnight is checked against the next date’s timetable', () => {
  assert.ok(p.timetable(timetable, 'st', '2026-12-12').home.includes(1495)); // runs on the 13th
  assert.ok(!p.timetable(timetable, 'st', '2026-12-13').home.includes(1495)); // the 14th is past its last day
});

const withFestival = () => {
  const d = data();
  d.places.push(place('fest', { kind: 'festival', localOwned: false, minutes: 120, hours: everyDay([['16:00', '24:00']]), validFrom: '2026-12-11', validTo: '2027-01-02' }));
  Object.assign(d.drives.minutes, { 'st|fest': 30, 'farm|fest': 30, 'cafe|fest': 30, 'dune|fest': 30, 'fort|fest': 30 });
  return d;
};

test('when the festival does not fit, we say which train home would make it fit', () => {
  const d = withFestival(), short = trip({ arrive: 930, depart: 1160 }); // 15:30 to 19:20
  assert.equal(p.festivalFits(short, d), false);
  assert.deepEqual(p.festivalFix(short, timetable, d), { depart: 1280 });
  assert.equal(p.festivalFix(trip({ arrive: 930, depart: 1280 }), timetable, d), null);
});

test('if no later train home helps, we suggest other trains, or say none will do', () => {
  const d = withFestival();
  const late = trip({ arrive: 1200, depart: 1495 }); // a typed time: 20:00, too late to arrive for it
  d.places.at(-1).hours = everyDay([['16:00', '21:00']]);
  assert.deepEqual(p.festivalFix(late, timetable, d), { arrive: 930, depart: 1280 });
  d.places.at(-1).hours = everyDay([['16:00', '17:00']]);
  assert.deepEqual(p.festivalFix(late, timetable, d), {});
});

test('no festival that day means no festival advice', () => {
  const d = withFestival();
  assert.equal(p.festivalFix(trip({ date: '2026-12-10', arrive: 930, depart: 1160 }), timetable, d), null);
  assert.equal(p.festivalFix(trip({ arrive: 930, depart: 1160 }), timetable, data()), null);
  assert.ok(p.trainChoices(trip({ date: '2026-12-10' }), timetable, d).every(c => c.festival === null));
});

test('every pair of trains gets a day, and the shortest day with the festival stands out', () => {
  const choices = p.trainChoices(trip(), timetable, withFestival());
  assert.equal(choices.length, 6);
  assert.ok(choices.every(c => c.plan && c.plan.ok && c.trip.depart === c.depart));
  const best = p.bestForFestival(choices);
  assert.deepEqual([best.arrive, best.depart], [930, 1280]);
  assert.ok(choices.filter(c => c.festival).every(c => c.depart - c.arrive >= best.depart - best.arrive));
  assert.ok(p.trainChoices(trip(), timetable, withFestival(), false).every(c => !('plan' in c)));
});

// --- explaining a plan ---

test('each stop says why it is there, from the data', () => {
  const lunchtime = trip({ arrive: 660, depart: 900 });
  const plan = p.comfyPlan(lunchtime, ['fort', 'cafe'], data());
  assert.deepEqual(p.whyStop(lunchtime, plan, 0, data()), []); // a fort by day needs no reason
  const evening = trip({ arrive: 1140, depart: 1380 });
  assert.deepEqual(p.whyStop(evening, p.comfyPlan(evening, ['fort'], data()), 0, data()), [{ key: 'daylight' }]);
  assert.deepEqual(p.whyStop(lunchtime, plan, 1, data()).map(r => r.key), ['lunch', 'local']);
  const farm = p.comfyPlan(trip(), ['farm'], data());
  assert.deepEqual(p.whyStop(trip(), farm, 0, data()), [{ key: 'local' }, { key: 'openUntil', time: 1320 }]);
});

test('a place open after the last train home says so', () => {
  const d = withFestival();
  d.places.at(-1).hours = { ...everyDay([['16:00', '24:00']]), sat: [['16:00', '02:00']] };
  const night = (date, depart) => {
    const t = trip({ date, arrive: 1120, depart });
    return p.openAfterLastTrain(t, p.timePlan(t, ['fest'], d).stops[0], timetable, d);
  };
  assert.equal(night('2026-12-12', 1495), 1560, 'Saturday: open until 02:00, last train 00:55');
  assert.equal(night('2026-12-11', 1495), null, 'Friday here: it closes at midnight, before the train');
  assert.equal(night('2026-12-12', 1280), null, 'there is a later train than the 21:20');
  const t = trip({ arrive: 1120, depart: 1495 });
  assert.equal(p.openAfterLastTrain(t, p.timePlan(t, ['fest'], d).stops[0], [], d), null, 'no timetable: we cannot say it is the last');
});

test('today, a train that has gone is no advice; somebody already here is told a later train home', () => {
  const d = withFestival();
  const here = trip({ arrive: 995, depart: 1160 }); // here since 16:35: no train came then
  assert.deepEqual(p.festivalFix(here, timetable, d), { arrive: 930, depart: 1280 });
  assert.deepEqual(p.festivalFix(here, timetable, d, 990), { depart: 1280 });
  const gone = trip({ arrive: 1200, depart: 1495 });
  d.places.at(-1).hours = everyDay([['16:00', '21:00']]);
  assert.notEqual(p.festivalFix(gone, timetable, d, 1190)?.arrive, 930);
});
