import { test } from 'node:test';
import assert from 'node:assert/strict';
import { alarmFile, alarmFileName, trainsFile, dubaiMoment, escapeText, fold, googleLink } from '../js/ics.js';
import { dubaiDate, dubaiMinutes } from '../js/time.js';
import { WORDS } from '../js/words.js';
import { trip } from './fixtures/data.js';

const made = Date.UTC(2026, 11, 12, 6, 0);
const file = (extra = {}) => alarmFile({ trip: trip(), leaveBy: 782, from: 'cafe', gates: 2, made, lang: 'en', ...extra });
// Undo the folding, then read "NAME;PARAMS:value" lines.
const unfold = text => text.replace(/\r\n /g, '');
const lines = text => unfold(text).split('\r\n').filter(Boolean);
const value = (text, name) => lines(text).filter(l => l.split(/[;:]/)[0] === name).map(l => l.slice(l.indexOf(':') + 1));
const moment = z => Date.UTC(+z.slice(0, 4), +z.slice(4, 6) - 1, +z.slice(6, 8), +z.slice(9, 11), +z.slice(11, 13), +z.slice(13, 15));

test('a calendar file has everything a calendar needs, in the right order', () => {
  const ls = lines(file());
  assert.deepEqual([ls[0], ls[1], ls.at(-1)], ['BEGIN:VCALENDAR', 'VERSION:2.0', 'END:VCALENDAR']);
  assert.ok(ls.some(l => l.startsWith('PRODID:')));
  for (const name of ['UID', 'DTSTAMP', 'DTSTART', 'DTEND', 'SUMMARY']) assert.equal(value(file(), name).length, 1, name);
  // every BEGIN has its END, and the alarms sit inside the event
  const open = [];
  for (const l of ls) {
    if (l.startsWith('BEGIN:')) open.push(l.slice(6));
    if (l.startsWith('END:')) assert.equal(open.pop(), l.slice(4));
  }
  assert.equal(open.length, 0);
  assert.ok(ls.indexOf('BEGIN:VALARM') > ls.indexOf('BEGIN:VEVENT') && ls.lastIndexOf('END:VALARM') < ls.indexOf('END:VEVENT'));
});

test('two alarms: get ready 15 minutes before, and leave now', () => {
  const text = file();
  assert.equal(lines(text).filter(l => l === 'BEGIN:VALARM').length, 2);
  assert.deepEqual(value(text, 'ACTION'), ['DISPLAY', 'DISPLAY']);
  assert.deepEqual(value(text, 'TRIGGER'), ['-PT15M', 'PT0M']);
  assert.deepEqual(value(text, 'DESCRIPTION').slice(1), ['Get ready: leave at 13:02', 'Leave now for the 13:50 train']);
  assert.equal(value(text, 'SUMMARY')[0], 'Leave for the 13:50 train');
  assert.equal(value(text, 'LOCATION')[0], 'cafe');
});

test('times are written in UTC from UAE time, whatever the phone is set to', () => {
  const text = file(); // leave 13:02, train 13:50 in the UAE: 09:02 and 09:50 UTC
  assert.equal(value(text, 'DTSTART')[0], '20261212T090200Z');
  assert.equal(value(text, 'DTEND')[0], '20261212T095000Z');
  assert.equal(value(text, 'DTSTAMP')[0], '20261212T060000Z');
  assert.ok(lines(text).every(l => !/^DT\w+:/.test(l) || /Z$/.test(l)), 'every date-time is UTC');
});

test('the 00:55 train: leave the evening before, and the date rolls over', () => {
  // arrive 18:40 on Fri 18 Dec, train home 00:55, which is already Sat 19 Dec
  const late = trip({ date: '2026-12-18', arrive: 1120, depart: 1495 });
  const text = alarmFile({ trip: late, leaveBy: 1420, made, lang: 'en' }); // leave at 23:40 on the 18th
  const start = moment(value(text, 'DTSTART')[0]), end = moment(value(text, 'DTEND')[0]);
  assert.equal(value(text, 'DTSTART')[0], '20261218T194000Z');
  assert.equal(value(text, 'DTEND')[0], '20261218T205500Z');
  assert.deepEqual([dubaiDate(start), dubaiMinutes(start, '2026-12-18')], ['2026-12-18', 1420]);
  assert.deepEqual([dubaiDate(end), dubaiMinutes(end, '2026-12-19')], ['2026-12-19', 55]);
  assert.equal(value(text, 'SUMMARY')[0], 'Leave for the 00:55 train');
  // and a leave time just after midnight belongs to the next day too
  const after = alarmFile({ trip: late, leaveBy: 1453, made, lang: 'en' });
  assert.equal(dubaiDate(moment(value(after, 'DTSTART')[0])), '2026-12-19');
  assert.equal(dubaiMoment('2026-12-18', 1453), Date.UTC(2026, 11, 18, 20, 13));
});

test('the same trip always gets the same id, so adding it again replaces the old one', () => {
  assert.equal(value(file(), 'UID')[0], value(file({ leaveBy: 770, made: made + 60000 }), 'UID')[0]);
  assert.notEqual(value(file(), 'UID')[0], value(alarmFile({ trip: trip({ depart: 900 }), leaveBy: 782, made, lang: 'en' }), 'UID')[0]);
  assert.equal(alarmFileName(trip()), 'qadimoon-2026-12-12.ics');
});

test('in Arabic, the words are Arabic and say so', () => {
  const text = alarmFile({ trip: trip(), leaveBy: 782, from: 'مقهى، ليوا', made, lang: 'ar' });
  assert.ok(lines(text).some(l => l.startsWith('SUMMARY;LANGUAGE=ar:')));
  assert.equal(value(text, 'SUMMARY')[0], WORDS.ar.alarmEvent.replace('{time}', '13:50'));
  assert.deepEqual(value(text, 'DESCRIPTION').slice(1), [
    WORDS.ar.alarmReady.replace('{time}', '13:02'), WORDS.ar.alarmLeave.replace('{time}', '13:50')]);
  assert.equal(value(text, 'LOCATION')[0], 'مقهى، ليوا', 'an Arabic comma is not a calendar comma');
  assert.ok(!/[⁦-⁩]/.test(text), 'no invisible direction marks');
});

test('every line ends in CRLF, and there are no bare new lines', () => {
  const text = alarmFile({ trip: trip(), leaveBy: 782, made, lang: 'ar' });
  assert.ok(text.endsWith('\r\n'));
  assert.equal(text.replace(/\r\n/g, '').match(/[\r\n]/), null);
});

test('long lines are folded at 75 bytes, and never inside an Arabic letter', () => {
  for (const lang of ['ar', 'en']) {
    const text = alarmFile({ trip: trip(), leaveBy: 782, from: 'مزرعة '.repeat(30), gates: 2, made, lang });
    const raw = text.split('\r\n').filter(Boolean);
    assert.ok(raw.some(l => l.startsWith(' ')), 'something was folded');
    for (const l of raw) {
      assert.ok(Buffer.byteLength(l) <= 75, `${Buffer.byteLength(l)} bytes: ${l}`);
      new TextDecoder('utf-8', { fatal: true }).decode(Buffer.from(l)); // throws if a letter was cut
    }
    assert.equal(value(text, 'LOCATION')[0], escapeText('مزرعة '.repeat(30)));
  }
});

test('folding counts bytes, not letters, and the carried-on lines keep their space', () => {
  assert.equal(fold('a'.repeat(75)), 'a'.repeat(75));
  assert.equal(fold('a'.repeat(76)), `${'a'.repeat(75)}\r\n a`);
  const arabic = 'ب'.repeat(80); // 160 bytes
  const parts = fold(arabic).split('\r\n');
  assert.deepEqual(parts.map(p => Buffer.byteLength(p)), [74, 75, 13]);
  assert.equal(parts.map((p, i) => (i ? p.slice(1) : p)).join(''), arabic);
  assert.equal(fold('😀'.repeat(19)).split('\r\n')[0], '😀'.repeat(18), 'a four-byte letter is never split');
});

test('commas, semicolons, backslashes and new lines are escaped', () => {
  assert.equal(escapeText('a,b;c\\d\ne'), 'a\\,b\\;c\\\\d\\ne');
  const text = file({ from: 'Farm, shop; café' });
  assert.equal(value(text, 'LOCATION')[0], 'Farm\\, shop\\; café');
  assert.match(value(text, 'DESCRIPTION')[0], /^Train home 13:50\.\\nGates close 13:48\.$/);
});

test('on a computer: a Google Calendar page with the trip filled in, at the right moments', () => {
  const url = new URL(googleLink({ trip: trip(), leaveBy: 782, from: 'cafe', gates: 2, lang: 'en' }));
  assert.equal(url.origin + url.pathname, 'https://calendar.google.com/calendar/render');
  assert.equal(url.searchParams.get('action'), 'TEMPLATE');
  assert.equal(url.searchParams.get('text'), WORDS.en.alarmEvent.replace('{time}', '13:50'));
  // the same start and end as the calendar file
  const file = alarmFile({ trip: trip(), leaveBy: 782, made, lang: 'en' });
  assert.equal(url.searchParams.get('dates'), `${value(file, 'DTSTART')[0]}/${value(file, 'DTEND')[0]}`);
  assert.equal(url.searchParams.get('location'), 'cafe');
});

test('train reminders: one event a train, 30 minutes of warning, in UTC, and the same id next time', () => {
  for (const lang of ['en', 'ar']) {
    const text = trainsFile({ trains: [{ date: '2026-12-19', at: 930, about: 236 }, { date: '2026-12-19', at: 1005, about: 240 }], station: 'liwa', place: 'Liwa', made, lang });
    assert.equal(value(text, 'UID').join(), 'in-2026-12-19-liwa-930@qadimoon,in-2026-12-19-liwa-1005@qadimoon');
    assert.equal(value(text, 'DTSTART')[0], '20261219T113000Z');
    assert.deepEqual(value(text, 'TRIGGER'), ['-PT30M', '-PT30M']);
    assert.match(value(text, 'SUMMARY')[0], /15:30.*236/);
    assert.ok(text.split('\r\n').every(l => new TextEncoder().encode(l).length <= 75));
  }
  const arabic = about => value(trainsFile({ trains: [{ date: '2026-12-19', at: 930, about }], station: 'liwa', place: 'ليوا', made, lang: 'ar' }), 'SUMMARY')[0];
  assert.match(arabic(4), /4 زوار/);
  assert.match(arabic(45), /45 زائرًا/);
});
