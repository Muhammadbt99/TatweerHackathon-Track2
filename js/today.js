// "Today at the front desk" (today.html): what a hotel's guests ask about all day, worked out from the timetable and
// the places we list. Nothing here is about a guest.
import { addDays, DAY, weekdayAt } from './time.js';
import { runsOn, timetable } from './planner.js';
import { RULES } from './rules.js';
import { km } from './eat.js';

const NIGHT = 240;
const NEAR = ['cafe', 'restaurant', 'shop', 'festival']; // where a guest goes to eat or buy something

// The day the sheet is for. After midnight it is still last night's sheet. Once it is too late to leave for the last
// train home (`drive`: minutes to the station), it is the next day's, if that day has trains.
export function sheetDay(trains, station, date, minutes, drive = 0) {
  const before = addDays(date, -1), after = addDays(date, 1), home = day => timetable(trains, station, day).home;
  const canLeave = (day, at) => home(day).some(m => m - RULES.backBefore - drive >= at);
  if (minutes < NIGHT && canLeave(before, minutes + DAY)) return { date: before, minutes: minutes + DAY };
  return home(date).length && !canLeave(date, minutes) && home(after).length ? { date: after, minutes: minutes - DAY } : { date, minutes };
}

// { arrive: [minutes], home: [{ leave, train, gone }] }: `drive` is the hotel's drive to the station, in minutes.
export function deskTrains(trains, station, date, drive, minutes) {
  const { arrive, home } = timetable(trains, station, date);
  return { arrive, home: home.map(train => { const leave = train - RULES.backBefore - drive; return { leave, train, gone: leave < minutes }; }) };
}

// Places by this station with hours we know for that day: [{ id, name, from, to, phone }]. A place still marked
// "check" has not been confirmed at all, so it is left out.
// `eat`: the map's places to eat (js/data.js), of which only those with hours can say so.
export const openToday = (places, station, date, eat = []) => [...places, ...eat.filter(p => p.hours).map(p => ({ ...p, nearestStation: p.station, status: 'open' }))]
  .filter(p => p.nearestStation === station && NEAR.includes(p.kind) && p.status === 'open' && runsOn(p, date) && p.hours?.[weekdayAt(date)]?.length)
  .flatMap(p => p.hours[weekdayAt(date)].map(([from, to]) => ({ id: p.id, name: p.name, from, to: to === '24:00' ? '00:00' : to, phone: p.phone ?? null })))
  .sort((a, b) => a.from.localeCompare(b.from));

// The nearest fuel station that has a name on the map, for guests who came by car: { name, km } or null.
export const nearestFuel = (essentials, station) => essentials.filter(p => p.kind === 'fuel' && p.name && p.station === station.id)
  .map(p => ({ name: p.name, km: km(p, station) })).sort((a, b) => a.km - b.km)[0] ?? null;
