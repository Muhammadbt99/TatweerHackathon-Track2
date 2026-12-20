// A shop that delivers: what it asked us to show, and no way to send a visitor on a long drive to it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { ONLINE_SHOPS } from '../js/online-shops.js';

const at = name => new URL(`../${name}`, import.meta.url);

test('Al Dhafra Honey shows the sizes, prices and website its owner sent', () => {
  const honey = ONLINE_SHOPS.find(p => p.id === 'al-dhafra-honey');
  assert.deepEqual(honey.menu.map(i => [i.name.en, i.price]), [['Sidr honey, 1 kg', 264], ['Sidr honey, 500 g', 132], ['Sidr honey, 300 g', 79.2]]);
  assert.equal(honey.website, 'https://aldhafrahoney.ae/');
  assert.match(honey.delivery.en, /Free delivery.*100/);
});

test('each shop is in both languages, has its photos, and is kept out of the planner', () => {
  const places = readFileSync(at('data/places.json'), 'utf8');
  for (const p of ONLINE_SHOPS) {
    for (const words of [p.name, p.place, p.about, p.delivery, ...p.menu.map(i => i.name)]) assert.ok(words.en && words.ar, p.id);
    for (const file of [p.cover, p.logo, ...p.menu.map(i => i.picture)]) assert.ok(existsSync(at(file)), file);
    for (const key of ['lat', 'lon']) assert.equal(key in p, false, `${p.id}: ${key}`);
    assert.equal(places.includes(p.name.en), false, p.id);
    assert.ok(p.website.startsWith('https://'), p.id);
  }
});
