// A calendar file with two alarms: "get ready" and "leave now". The app cannot wake a
// closed phone, but the phone's own calendar can. Made on the phone: nothing is sent.
//
// Times go in as UTC ("Z"), worked out from minutes since midnight of the trip date in the UAE,
// so the 00:55 train lands on the right night whatever time zone the phone is set to.
import { t, tripWords } from './words.js';
import { clockText, dubaiMinutes } from './time.js';
import { RULES } from './rules.js';

// Minutes since midnight of `date` in the UAE → the real moment, in milliseconds.
// The other way round from dubaiMinutes, so the UAE's time zone stays written in one place.
export function dubaiMoment(date, minutes) {
  const midnight = Date.parse(`${date}T00:00:00Z`);
  return midnight + (minutes - dubaiMinutes(midnight, date)) * 60000;
}

// 19:40 UTC on 19 Dec 2026 → "20261219T194000Z"
const stamp = ms => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');

// Commas, semicolons, backslashes and new lines mean something in a calendar file.
export const escapeText = text => String(text).replace(/[\\;,]/g, c => `\\${c}`).replace(/\r?\n/g, '\\n');

const bytes = ch => { const c = ch.codePointAt(0); return c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4; };

// Calendar lines may be at most 75 bytes. Longer ones carry on after a new line and a space.
// We count bytes, not letters (an Arabic letter is two), and never cut a letter in half.
export function fold(line) {
  const parts = [];
  let part = '', size = 0;
  for (const ch of line) {
    const limit = parts.length ? 74 : 75; // the space at the start of a carried-on line counts too
    if (size + bytes(ch) > limit) { parts.push(part); part = ''; size = 0; }
    part += ch;
    size += bytes(ch);
  }
  parts.push(part);
  return parts.join('\r\n ');
}

// { trip, leaveBy, from, gates, made, lang } → the text of a .ics file.
// `from` is where you leave from, `gates` how many minutes before the train they close,
// `made` the moment the file is made (milliseconds).
export function alarmFile({ trip, leaveBy, from = '', gates = null, made, lang }) {
  const words = (key, vars) => escapeText(tripWords(trip, key, vars, lang));
  const train = clockText(trip.depart), leave = clockText(leaveBy);
  const about = [
    tripWords(trip, 'trainAt', { time: train }, lang) + '.',
    gates && !trip.by ? t('gates', { time: clockText(trip.depart - gates) }, lang) : '',
  ].filter(Boolean).join('\n');
  const alarm = (before, key, vars) => [
    'BEGIN:VALARM', 'ACTION:DISPLAY', `TRIGGER:${before ? `-PT${before}M` : 'PT0M'}`, `DESCRIPTION:${key === 'alarmReady' ? escapeText(t(key, vars, lang)) : words(key, vars)}`, 'END:VALARM',
  ];
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//Qadimoon//${lang.toUpperCase()}`, 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    // the same trip always gets the same id, so adding it again changes the old one
    `UID:${trip.date}-${trip.station}-${trip.depart}@qadimoon`,
    `DTSTAMP:${stamp(made)}`,
    `DTSTART:${stamp(dubaiMoment(trip.date, leaveBy))}`,
    `DTEND:${stamp(dubaiMoment(trip.date, trip.depart))}`,
    `SUMMARY;LANGUAGE=${lang}:${words('alarmEvent', { time: train })}`,
    from && `LOCATION;LANGUAGE=${lang}:${escapeText(from)}`,
    `DESCRIPTION;LANGUAGE=${lang}:${escapeText(about)}`,
    ...alarm(RULES.getReady, 'alarmReady', { time: leave }),
    ...alarm(0, 'alarmLeave', { time: train }),
    'END:VEVENT', 'END:VCALENDAR',
  ].filter(Boolean);
  return lines.map(fold).join('\r\n') + '\r\n';
}

export const alarmFileName = trip => `qadimoon-${trip.date}.ics`;

// The same trip as a Google Calendar page with the event filled in, for a computer, where a
// downloaded file has nowhere useful to go. Nothing is sent until you press Save there.
export function googleLink({ trip, leaveBy, from = '', gates = null, lang }) {
  const train = clockText(trip.depart);
  const details = [tripWords(trip, 'trainAt', { time: train }, lang) + '.', gates && !trip.by ? t('gates', { time: clockText(trip.depart - gates) }, lang) : '']
    .filter(Boolean).join('\n');
  const query = new URLSearchParams({
    action: 'TEMPLATE',
    text: tripWords(trip, 'alarmEvent', { time: train }, lang),
    dates: `${stamp(dubaiMoment(trip.date, leaveBy))}/${stamp(dubaiMoment(trip.date, trip.depart))}`,
    details,
  });
  if (from) query.set('location', from);
  return `https://calendar.google.com/calendar/render?${query}`;
}

// For owners and drivers: one event for each train that gets in, with an alarm before it.
// trains: [{ date, at (minutes) }]. Adding a newer file changes the same events.
export const TRAIN_ALARM = 30; // minutes before the train gets in
export function trainsFile({ trains, station, place, made, lang }) {
  const words = (key, vars) => escapeText(t(key, vars, lang));
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//Qadimoon//${lang.toUpperCase()}`, 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    ...trains.flatMap(({ date, at }) => {
      const facts = { time: clockText(at) };
      return [
        'BEGIN:VEVENT', `UID:in-${date}-${station}-${at}@qadimoon`, `DTSTAMP:${stamp(made)}`,
        `DTSTART:${stamp(dubaiMoment(date, at))}`, `DTEND:${stamp(dubaiMoment(date, at + 30))}`, 'TRANSP:TRANSPARENT',
        `SUMMARY;LANGUAGE=${lang}:${words('trainCal.event', facts)}`,
        `LOCATION;LANGUAGE=${lang}:${escapeText(place)}`,
        `DESCRIPTION;LANGUAGE=${lang}:${words('trainCal.about')}`,
        'BEGIN:VALARM', 'ACTION:DISPLAY', `TRIGGER:-PT${TRAIN_ALARM}M`, `DESCRIPTION:${words('trainCal.event', facts)}`, 'END:VALARM',
        'END:VEVENT',
      ];
    }), 'END:VCALENDAR'];
  return lines.map(fold).join('\r\n') + '\r\n';
}

// Hands a calendar file to the phone. An iPhone shows "Add to Calendar" for a file opened from a website, not for
// a download or one made in the page, so our server holds it for five minutes (serve.py, Calendars). Everything
// else gets a download, made on the phone.
export const onIphone = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
async function openOnIphone(text) {
  try {
    const answer = await fetch('api/calendar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text }) });
    const { id } = await answer.json();
    if (!answer.ok || !id) throw new Error('not held');
    location.href = `api/calendar/${id}.ics`;
  } catch { location.href = `data:text/calendar;charset=utf-8,${encodeURIComponent(text)}`; } // no signal: some versions open this
}
export function giveCalendar(text, name) {
  if (onIphone()) { openOnIphone(text); return false; }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  return true;
}
