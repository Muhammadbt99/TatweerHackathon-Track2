// The next 30 days as a calendar. Under each day: how many trains get in at the chosen station.
// A day our timetable does not reach yet is faint, but can still be picked: the visitor types the times from the ticket.
import { el } from './dom.js';
import { t, dateText, language } from './words.js';
import { addDays, dubaiDate } from './time.js';
import { timetable } from './planner.js';
import { now } from './clock.js';

const DAYS = 30;
const asDate = date => new Date(`${date}T00:00:00Z`);

export function calendarSheet(app, pick) {
  const { form } = app, today = dubaiDate(now()), locale = language() === 'ar' ? 'ar-AE-u-nu-latn' : 'en-GB';
  const say = (date, how) => new Intl.DateTimeFormat(locale, { timeZone: 'UTC', ...how }).format(asDate(date));
  const dates = Array.from({ length: DAYS }, (_, i) => addDays(today, i));
  const column = date => (asDate(date).getUTCDay() + 6) % 7; // the week starts on Monday here
  const week = Array.from({ length: 7 }, (_, i) => addDays('2026-12-21', i)); // any Monday
  const day = date => {
    const trains = form.by ? 0 : timetable(app.data.trains, form.station, date).arrive.length, chosen = date === form.date;
    const note = form.by ? '' : trains ? t(trains === 1 ? 'calendar.train' : 'calendar.trains', { n: trains }) : t('noTimetableShort');
    return el('button', { type: 'button', class: `cal-day${trains || form.by ? '' : ' none'}`, 'data-day': date, 'aria-current': date === today ? 'date' : null, 'aria-pressed': String(chosen),
      'aria-label': `${date === today ? `${t('todayWord')}, ` : ''}${dateText(date)}${note && `. ${note}`}`, style: `grid-column:${column(date) + 1}`,
      onclick: () => { box.close(); pick(date); } }, el('b', {}, String(Number(date.slice(8)))), !form.by && el('small', {}, trains ? String(trains) : '–'));
  };
  const months = [...new Set(dates.map(date => date.slice(0, 7)))].map(month => el('section', { class: 'cal-month' },
    el('h3', {}, say(`${month}-01`, { month: 'long', year: 'numeric' })),
    el('div', { class: 'cal-grid' }, week.map(date => el('span', { class: 'cal-week', 'aria-hidden': 'true' }, say(date, { weekday: language() === 'ar' ? 'narrow' : 'short' }))),
      dates.filter(date => date.startsWith(month)).map(day))));
  const box = app.sheet(t('calendar.title'), form.by ? '' : el('p', { class: 'cal-key' }, t('calendar.key', { station: app.stationName(form.station) })), ...months);
  app.redoSheet = () => calendarSheet(app, pick); // in the other language, if it changes while open
  (box.querySelector('[aria-pressed=true]') ?? box.querySelector('.cal-day'))?.focus();
}
