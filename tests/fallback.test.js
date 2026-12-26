// Every page has the same small "Something didn't load" note, and every page's script hides it once started.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = file => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const PAGES = { 'today.html': 'js/today-page.js', 'taxi.html': 'js/taxi-page.js', 'why.html': 'js/why-page.js', 'local.html': 'js/local-page.js', 'index.html': 'js/app.js', 'board.html': 'js/board.js', 'business.html': 'js/business-page.js', 'join.html': 'js/join.js', 'here.html': 'js/here-page.js', 'car.html': 'js/car.js', 'stage.html': 'js/stage.js', 'food.html': 'js/food-page.js', 'mine.html': 'js/mine-page.js', 'ask.html': 'js/ask-page.js', 'trip.html': 'js/trip-page.js', 'try.html': 'js/try-page.js', 'together.html': 'js/together-page.js', 'numbers.html': 'js/numbers-page.js', 'door.html': 'js/door-page.js', 'passport.html': 'js/passport-page.js', 'watch.html': 'js/watch-page.js', 'present.html': 'js/present.js' };
const note = html => html.match(/<!-- If the page cannot start[\s\S]*?<\/script>/)?.[0];

test('the note is in every page, the same each time', () => {
  const first = note(read('index.html'));
  assert.ok(first);
  for (const page of Object.keys(PAGES)) assert.equal(note(read(page)), first, page);
});

test('the note comes before the page script, so it is ready if that script fails', () => {
  for (const [page, script] of Object.entries(PAGES)) {
    const html = read(page);
    assert.ok(html.indexOf('id="oops"') < html.indexOf(`<script type="module" src="${script}">`), page);
  }
});

test('every page script marks itself started', () => {
  for (const script of Object.values(PAGES)) assert.match(read(script), /\bstarted\(\);/, script);
});

test('the note speaks both languages and has a real button', () => {
  const html = note(read('index.html'));
  assert.match(html, /Something didn’t load/); // the same curly apostrophe as js/words.js
  assert.match(html, /lang="ar"/);
  assert.match(html, /<button type="button" onclick="location.reload\(\)"/);
});
