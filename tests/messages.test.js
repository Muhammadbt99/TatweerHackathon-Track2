import { test } from 'node:test';
import assert from 'node:assert/strict';
import { callLink, planText, visitMessage, whatsappLink } from '../js/messages.js';
import { timePlan } from '../js/planner.js';
import { data, trip } from './fixtures/data.js';

const cafe = { name: { en: 'Palm Cafe', ar: 'مقهى النخلة' } };

test('the message says who, when and how many, in both languages', () => {
  const en = visitMessage(cafe, trip(), 665, 'en'), ar = visitMessage(cafe, trip({ people: 1 }), 665, 'ar');
  for (const part of ['Palm Cafe', '4 people', '11:05', '12 Dec']) assert.ok(en.includes(part), part);
  for (const part of ['مقهى النخلة', 'شخص واحد', '11:05']) assert.ok(ar.includes(part), part);
  assert.ok(!/[{}]/.test(en + ar));
});

test('where we are not sure of the hours, the message asks', () => {
  for (const [lang, ask] of [['en', 'Will you be open then?'], ['ar', 'هل ستكونون مفتوحين وقتها؟']]) {
    assert.ok(visitMessage({ ...cafe, status: 'check' }, trip(), 665, lang).endsWith(ask));
    assert.ok(!visitMessage({ ...cafe, status: 'open', hours: {} }, trip(), 665, lang).includes(ask));
  }
});

test('phone numbers become working links', () => {
  assert.equal(callLink('+971 50 135 1118'), 'tel:+971501351118');
  assert.equal(whatsappLink('+971 50 135 1118', 'Hi & bye'), 'https://wa.me/971501351118?text=Hi%20%26%20bye');
});

test('a shared plan has every stop and the time to leave', () => {
  const app = { trip: () => trip(), stationName: () => 'Liwa', placeName: id => id.toUpperCase() };
  const text = planText(app, timePlan(trip(), ['farm', 'cafe'], data()));
  assert.deepEqual(text.split('\n').slice(1), ['10:20 train arrives', '10:47 FARM', '11:23 CAFE', '13:02 LEAVE for the train', '13:50 train home']);
});
