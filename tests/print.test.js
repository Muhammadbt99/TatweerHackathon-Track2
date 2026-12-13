import { test } from 'node:test';
import assert from 'node:assert/strict';
import { paperPlan } from '../js/print.js';
import { startDay, runLate } from '../js/live.js';
import { setLanguage, WORDS } from '../js/words.js';
import { data, place, trip } from './fixtures/data.js';

// A pretend app, with what the paper needs. farm then cafe: leave by 782, train 830.
function fakeApp(extra = {}) {
  const d = data();
  d.places[0] = place('farm', { phone: '+971500000001' });
  d.places[1] = place('cafe', { kind: 'cafe', whatsapp: '+971500000002' });
  const all = {
    places: d.places, plan: d, gatesClose: 2, railPhone: '8000000', checked: { trains: '2026-12-10' },
    rides: [
      { name: { en: 'Taxi', ar: 'تاكسي' }, kind: 'taxi', phone: '600000000', status: 'confirmed', stations: ['st'] },
      { name: { en: 'Hotel cars', ar: 'سيارات الفندق' }, phone: '+97120000000', status: 'reported', stations: ['st'] },
      { name: { en: 'App rides' }, phone: null, status: 'reported', stations: ['st'] },
      { name: { en: 'Elsewhere' }, phone: '111', status: 'confirmed', stations: ['other'] },
    ],
  };
  return {
    screen: 'day', data: all, order: ['farm', 'cafe'], day: null,
    trip: () => trip(), placeName: id => id, stationName: id => `Station ${id}`, ...extra,
  };
}

test('the paper has the time to leave, every stop, and the train', () => {
  const p = paperPlan(fakeApp());
  assert.equal(p.leaveBy, 782);
  assert.equal(p.lead, 'For the 13:50 train, leave by');
  assert.equal(p.gates, 'Gates close 13:48.');
  assert.deepEqual(p.rows.map(r => [r.at, r.text]), [[620, 'Train arrives'], [647, 'farm'], [683, 'cafe'], [782, 'Leave for the train'], [830, 'Your train home']]);
  assert.deepEqual(p.rows.filter(r => r.key).map(r => r.at), [782], 'only "leave for the train" stands out');
  assert.equal(p.rows[1].note, 'until 11:17');
  assert.equal(p.where, 'Station st · Sat 12 Dec');
});

test('the paper has the phone numbers: places, rides at this station, and the railway', () => {
  const p = paperPlan(fakeApp());
  assert.deepEqual(p.rows.map(r => r.phone ?? null), [null, '+971500000001', '+971500000002', null, null]);
  assert.deepEqual(p.phones, [
    { name: 'Taxi', phone: '600000000', flag: 'Not checked that it sends cars to the station' }, // found in review
    { name: 'Hotel cars', phone: '+97120000000', flag: 'Not checked by us' },
    { name: 'Call the railway', phone: '8000000', flag: null },
  ]);
});

test('on "Now" the paper follows the day you started, changes and all', () => {
  const app = fakeApp({ screen: 'now' });
  app.day = runLate(startDay(trip(), ['farm', 'cafe'], app.data.plan), 650, app.data.plan).day;
  const p = paperPlan(app);
  assert.equal(p.rows[1].note, 'until 11:32', 'the farm runs 15 minutes later');
  // but "My day" prints the plan on "My day"
  assert.equal(paperPlan({ ...app, screen: 'day' }).rows[1].note, 'until 11:17');
});

test('nothing to print without a plan that works', () => {
  assert.equal(paperPlan(fakeApp({ order: [] })), null);
  assert.equal(paperPlan(fakeApp({ trip: () => null })), null);
  assert.equal(paperPlan(fakeApp({ trip: () => trip({ depart: 640 }) })), null, 'not enough time');
});

test('the paper speaks Arabic too', () => {
  setLanguage('ar');
  const p = paperPlan(fakeApp());
  setLanguage('en');
  assert.equal(p.title, WORDS.ar.appName);
  assert.equal(p.lead, WORDS.ar.leaveBy.replace('{time}', '13:50'));
  assert.equal(p.phones[0].name, 'تاكسي');
  assert.equal(p.foot.at(-1), WORDS.ar.paperTicket);
});

test('a train home after midnight: the paper names its date and marks the times that are the next day', () => {
  const p = paperPlan(fakeApp({ trip: () => trip({ depart: 1495 }) }));
  assert.match(p.lead, /^For the 00:55 train on Sun 13 Dec, leave by$/);
});
