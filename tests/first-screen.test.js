// The words index.html shows before the app has loaded are the app's own words, in both languages.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { t } from '../js/words.js';

test('the first screen in the page says what the app says', () => {
  const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  for (const key of ['brandMeans', 'tagline', 'doorVisit', 'doorVisitWhy']) assert.ok(page.includes(`data-ar="${t(key, {}, 'ar')}">${t(key, {}, 'en')}<`), key);
});
