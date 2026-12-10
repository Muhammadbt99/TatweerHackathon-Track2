import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as t from '../js/time.js';

test('times are understood however people type them', () => {
  for (const [typed, want] of [['1350', '13:50'], ['13:50', '13:50'], ['950', '09:50'],
    ['9.5', '09:05'], ['13', '13:00'], ['٠٩:٣٠', '09:30'], ['1 30', '01:30'], ['00:00', '00:00']]) {
    assert.equal(t.tidyTime(typed), want, typed);
  }
});

test('nonsense is not a time', () => {
  for (const typed of ['', null, '25:00', '12:60', 'abc', '12345', '-5']) {
    assert.equal(t.tidyTime(typed), null, String(typed));
  }
});

test('minutes turn back into a 24-hour clock, also after midnight', () => {
  assert.equal(t.toMinutes('13:05'), 785);
  assert.equal(t.clockText(785), '13:05');
  assert.equal(t.clockText(785.9), '13:05');
  assert.equal(t.clockText(1470), '00:30');
});

test('a train home earlier than your arrival leaves the next day', () => {
  assert.equal(t.departAfter(620, 830), 830);
  assert.equal(t.departAfter(1300, 20), 1460);
  assert.equal(t.departAfter(600, 600), 2040);
});

test('dates and weekdays follow the visit past midnight', () => {
  assert.equal(t.addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(t.weekdayAt('2026-12-12'), 'sat');
  assert.equal(t.weekdayAt('2026-12-12', 1441), 'sun');
});

test('the clock is UAE time, not the phone’s time zone', () => {
  const ms = Date.UTC(2026, 11, 12, 22, 30); // 02:30 on 13 Dec in the UAE
  assert.equal(t.dubaiDate(ms), '2026-12-13');
  assert.equal(t.dubaiMinutes(ms, '2026-12-13'), 150);
  assert.equal(t.dubaiMinutes(ms, '2026-12-12'), 1590);
});
