import test from 'node:test';
import assert from 'node:assert/strict';
import { locate } from '../js/locate.js';

// A phone that gives these accuracies one after the other, or an error.
const phone = (...answers) => {
  const geo = { stopped: 0, clearWatch: () => { geo.stopped += 1; }, watchPosition: (ok, no) => {
    answers.forEach((a, i) => setTimeout(() => (typeof a === 'number' ? ok({ coords: { latitude: 23, longitude: 53, accuracy: a } }) : no(a)), i * 5));
    return 7;
  } };
  return geo;
};

test('it waits past the first rough guess for the good one, then stops', async () => {
  const geo = phone(25000, 900, 12);
  assert.equal((await locate({ geo, wait: 500 })).accuracy, 12);
  assert.equal(geo.stopped, 1);
});
test('a guess 25 km wide is never passed on', async () => {
  await assert.rejects(locate({ geo: phone(25000), wait: 40 }), { why: 'rough' });
});
test('time is up: the best so far, if it is close enough to help', async () => {
  assert.equal((await locate({ geo: phone(700, 300, 450), wait: 60 })).accuracy, 300);
  await assert.rejects(locate({ geo: phone(300), wait: 40, most: 200 }), { why: 'rough' });
});
test('refused, or a browser with no location at all', async () => {
  await assert.rejects(locate({ geo: phone({ code: 1 }), wait: 500 }), { why: 'none' });
  await assert.rejects(locate({ geo: null }), { why: 'none' });
});
