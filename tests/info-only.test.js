// A business whose owner agreed but that visitors cannot go to: shown for information, never sent anyone.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { INFO_ONLY, infoOnlyFor } from '../js/info-only.js';

const read = name => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');

test('no information-only business has a place on the map, a phone or a spot in the planner', () => {
  const data = read('data/places.json') + read('data/drive-times.json') + read('data/eat.json');
  for (const p of INFO_ONLY) {
    for (const key of ['lat', 'lon', 'phone', 'whatsapp', 'hours', 'minutes']) assert.equal(key in p, false, `${p.id}: ${key}`);
    assert.equal(data.includes(p.id) || data.includes(p.name.en), false, `${p.id} is in the app's place data`);
  }
});

test('each one says why not to go, in both languages, and its yes is in the contact log', () => {
  const log = read('evidence/contact-log.csv');
  for (const p of INFO_ONLY) {
    assert.ok(p.notes.length > 0 && p.notes.every(n => n.en && n.ar), p.id);
    assert.ok(log.split('\n').some(line => line.startsWith(`${p.agreed},${p.name.en},`) && line.includes(',yes,')), p.id);
  }
});

test('La Familia Farm shows both conditions its owner set, near Liwa only', () => {
  const [farm] = infoOnlyFor('liwa');
  assert.equal(farm.id, 'la-familia-farm');
  assert.match(farm.notes.map(n => n.en).join(' '), /sales are paused.*Not open to visitors/);
  assert.deepEqual(infoOnlyFor('madinat-zayed'), []);
});
