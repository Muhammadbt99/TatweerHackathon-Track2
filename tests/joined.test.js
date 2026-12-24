// Places whose owner agreed in writing (js/joined.js): Sables Cafe, Liwa branch.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { joinedFor } from '../js/joined.js';

const root = new URL('../', import.meta.url);
const places = JSON.parse(readFileSync(new URL('data/places.json', root), 'utf8')).places;
const drives = JSON.parse(readFileSync(new URL('data/drive-times.json', root), 'utf8')).minutes;
const log = readFileSync(new URL('evidence/contact-log.csv', root), 'utf8');

test('Sables Cafe Liwa: owner agreed, open 4 pm to 1 am every day, with its photo', () => {
  const p = places.find(x => x.id === 'sables-cafe-liwa');
  assert.ok(p, 'in data/places.json');
  assert.equal(p.ownerAgreed, true);
  assert.equal(p.nearestStation, 'liwa');
  for (const day of ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']) assert.deepEqual(p.hours[day], [['16:00', '01:00']]);
  assert.ok(p.name.en && p.name.ar && p.what.en && p.what.ar && p.hoursNote.en && p.hoursNote.ar, 'both languages');
  assert.ok(existsSync(new URL(p.picture, root)), 'the photo is in the repo');
  assert.equal(typeof drives['liwa|sables-cafe-liwa'], 'number');
  assert.match(log, /^2026-12-24,Sables Cafe \(Liwa branch\),.*,yes,/m, 'the yes is in the contact log');
});

test('the card shows only owners who agreed, near the chosen station', () => {
  assert.deepEqual(joinedFor(places, 'liwa').map(p => p.id), ['sables-cafe-liwa']);
  assert.deepEqual(joinedFor(places, 'madinat-zayed'), []);
  assert.deepEqual(joinedFor(undefined, 'liwa'), []);
});

test('every drive we have minutes for has its km too, or My day shows no taxi price', () => {
  const { minutes, km } = JSON.parse(readFileSync(new URL('data/drive-times.json', root), 'utf8'));
  assert.deepEqual(Object.keys(minutes).filter(pair => typeof km[pair] !== 'number'), []);
});
