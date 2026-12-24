// "Today at the front desk" (today.html): what a hotel's guests ask about all day, worked out from the timetable and
// the places we list. Nothing here is about a guest.
import { addDays, DAY, weekdayAt } from './time.js';
import { runsOn, timetable } from './planner.js';
import { RULES } from './rules.js';

const NIGHT = 240;
const NEAR = ['cafe', 'restaurant', 'shop', 'festival']; // where a guest goes to eat or buy something

// The day the sheet is for. After midnight it is still last night's sheet, until its last train home has gone.
export function sheetDay(trains, station, date, minutes) {
  const before = addDays(date, -1);
  return minutes < NIGHT && timetable(trains, station, before).home.some(m => m >= DAY + minutes) ? { date: before, minutes: minutes + DAY } : { date, minutes };
}

// { arrive: [minutes], home: [{ leave, train, gone }] }: `drive` is the hotel's drive to the station, in minutes.
export function deskTrains(trains, station, date, drive, minutes) {
  const { arrive, home } = timetable(trains, station, date);
  return { arrive, home: home.map(train => { const leave = train - RULES.backBefore - drive; return { leave, train, gone: leave < minutes }; }) };
}

// Places by this station with hours we know for that day: [{ id, name, from, to, phone }]. A place still marked
// "check" has not been confirmed at all, so it is left out.
export const openToday = (places, station, date) => places
  .filter(p => p.nearestStation === station && NEAR.includes(p.kind) && p.status === 'open' && runsOn(p, date) && p.hours?.[weekdayAt(date)]?.length)
  .flatMap(p => p.hours[weekdayAt(date)].map(([from, to]) => ({ id: p.id, name: p.name, from, to: to === '24:00' ? '00:00' : to, phone: p.phone ?? null })))
  .sort((a, b) => a.from.localeCompare(b.from));
