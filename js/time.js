// Time helpers. Inside the app a time is "minutes since midnight of the day you
// arrive", so 10:20 is 620 and 00:30 the next morning is 1470. Plain numbers are
// easy to add up and easy to test.

export const DAY = 1440;
const DUBAI_OFFSET = 4 * 60; // minutes. The UAE never changes its clocks.
const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

// People type times in many ways: "1350", "13.50", "9:5", Arabic digits.
// Returns "HH:MM", or null if it is not a real time.
export function tidyTime(text) {
  const latin = String(text ?? '')
    .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .trim();
  let h, m;
  const split = latin.match(/^(\d{1,2})\s*[:.\s]\s*(\d{1,2})$/);
  if (split) [, h, m] = split;
  else if (/^\d{1,2}$/.test(latin)) [h, m] = [latin, '0'];
  else if (/^\d{3,4}$/.test(latin)) [h, m] = [latin.slice(0, -2), latin.slice(-2)];
  else return null;
  if (+h > 23 || +m > 59) return null;
  return `${h.padStart(2, '0')}:${m.padStart(2, '0')}`;
}

export function toMinutes(text) {
  const tidy = tidyTime(text);
  if (!tidy) return null;
  const [h, m] = tidy.split(':').map(Number);
  return h * 60 + m;
}

// 620 → "10:20". Times after midnight wrap round: 1470 → "00:30".
export function clockText(minutes) {
  const t = ((Math.floor(minutes) % DAY) + DAY) % DAY;
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
}

// A train that leaves at or before the time you arrive must leave the next day.
export function departAfter(arrive, depart) {
  return depart <= arrive ? depart + DAY : depart;
}

// --- dates ("2026-12-12") ---

function utc(date) {
  const [y, m, d] = date.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

export function addDays(date, n) {
  return new Date(utc(date) + n * 86400000).toISOString().slice(0, 10);
}

// The weekday at a given minute; minute 1500 is already the next day.
export function weekdayAt(date, minutes = 0) {
  return WEEKDAYS[new Date(utc(date) + Math.floor(minutes / DAY) * 86400000).getUTCDay()];
}

// Today's date in the UAE, whatever time zone the phone is set to.
export function dubaiDate(ms) {
  return new Date(ms + DUBAI_OFFSET * 60000).toISOString().slice(0, 10);
}

// Real clock → minutes since midnight of `date` in the UAE (with a fraction).
export function dubaiMinutes(ms, date) {
  return (ms + DUBAI_OFFSET * 60000 - utc(date)) / 60000;
}

// A time to show on a screen: it reads left to right in Arabic too.
// When a place closes. "Open until midnight" is easier to read than "Open until 00:00".
const MIDNIGHT = { en: 'midnight', ar: 'منتصف الليل' };
export const closing = (minutes, lang = 'en') => (minutes % DAY === 0 ? MIDNIGHT[lang] ?? MIDNIGHT.en : time(minutes));

export const time = minutes => `\u2066${clockText(minutes)}\u2069`;
