// The cafe game on why.html: fair halves, and a score that is only what the player did.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, outcome, tally } from '../js/guess.js';

test('three trains to guess, then three with taps, and neither half is easier', () => {
  for (let i = 0; i < 200; i++) {
    const g = newGame(), size = n => (n < 5 ? 'quiet' : n < 12 ? 'normal' : 'busy');
    assert.deepEqual(g.map(r => r.told === null), [true, true, true, false, false, false]);
    for (const half of [g.slice(0, 3), g.slice(3)]) assert.deepEqual(half.map(r => size(r.came)).sort(), ['busy', 'normal', 'quiet']);
    for (const r of g.slice(3)) assert.ok(r.told > 0 && r.told <= r.came);
  }
});
test('the score adds up what was binned and who went hungry, and can be worse with taps', () => {
  assert.deepEqual(outcome(10, 4), { binned: 6, missed: 0 });
  assert.deepEqual(outcome(4, 10), { binned: 0, missed: 6 });
  const rounds = [{ came: 4, told: null }, { came: 9, told: 6 }];
  assert.deepEqual(tally(rounds, [4, 0]), { guess: { binned: 0, missed: 0 }, told: { binned: 0, missed: 9 } });
});
