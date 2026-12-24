// join.html opens on a hall's bad signal: it asks for all its files at once, and pulls in nothing it does not use.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = file => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const files = (file, seen = new Set()) => {
  if (seen.has(file)) return seen;
  seen.add(file);
  for (const [, next] of read(file).matchAll(/^(?:import|export)[^;]*?from '\.\/([^']+)'/gm)) files(`js/${next}`, seen);
  return seen;
};

test('join.html asks at once for exactly the scripts it needs', () => {
  const asked = [...read('join.html').matchAll(/rel="modulepreload" href="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(asked.sort(), [...files('js/join.js')].sort());
});

test('the day-planning screen stays out of it', () => assert.ok(!files('js/join.js').has('js/screen-day.js')));
