// "Same as last time": one tap fills in how they came, how many they were, and the times they had, from the last trip kept
// on this phone (js/trips.js). Trains that do not run on the new day move to the nearest that does, and we say so.
import { el, icon } from './dom.js';
import { addDays, clockText, dubaiDate, dubaiMinutes, toMinutes } from './time.js';
import { language, peopleText, t } from './words.js';
import { now } from './clock.js';
import { WAYS, sizesFor } from './rules.js';
import { snapTrains, timetable } from './planner.js';
import { pastTrips } from './trips.js';

export const SAME_WORDS = {
  en: { title: 'Same as last time', moved: '{was} doesn’t run that day, so we picked {is}.', tomorrow: 'That time has passed today, so this is for tomorrow.', none: 'We don’t know that day’s trains. Last time: {was}.' },
  ar: { title: 'مثل المرة الماضية', moved: 'لا يعمل قطار {was} في ذلك اليوم، فاخترنا {is}.', tomorrow: 'فات هذا الوقت اليوم، فالخطة ليوم غد.', none: 'لا نعرف قطارات ذلك اليوم. في المرة الماضية: {was}.' },
};
const say = (key, vars = {}) => SAME_WORDS[language()][key].replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
const ltr = text => `\u2066${text}\u2069`;

// The form filled in from `kept`, for the day already picked: { form, notes: [{ key, was, is }] }.
// `clock`: { date, minutes }, now in the UAE. A time already gone today means tomorrow.
export function sameAsLast(kept, form, trains, clock) {
  const by = WAYS.includes(kept.by) && kept.by !== 'train' ? kept.by : '', arrive = clockText(kept.arrive), depart = clockText(kept.depart);
  const notes = [], people = Number.isInteger(kept.people) && kept.people >= 1 ? kept.people : form.people;
  const next = { ...form, by, station: kept.station, arrive, depart, people: Math.min(people, sizesFor(by, false).at(-1)) };
  if (by) next.start = kept.start ?? form.start;
  if (kept.backBefore) next[by ? 'busBefore' : 'backBefore'] = kept.backBefore;
  const fit = date => (by ? { arrive, depart } : snapTrains({ station: kept.station, date, arrive, depart }, trains));
  let fitted = fit(next.date);
  if (next.date === clock.date && toMinutes(fitted.arrive) <= clock.minutes) {
    next.date = addDays(clock.date, 1);
    fitted = fit(next.date);
    notes.push({ key: 'tomorrow' });
  }
  if (!by) {
    const runs = timetable(trains, kept.station, next.date);
    if (!runs.arrive.length || !runs.home.length) { // no timetable for that day: their ticket says
      if (!runs.arrive.length) fitted.arrive = '';
      if (!runs.home.length) fitted.depart = '';
      notes.push({ key: 'none', was: `${arrive}–${depart}` });
    }
    for (const [was, is] of [[arrive, fitted.arrive], [depart, fitted.depart]]) if (is && is !== was) notes.push({ key: 'moved', was, is });
  }
  return { form: Object.assign(next, fitted), notes };
}

let said = null; // { for: the trip, notes }: shown until something in the trip is changed
const tripKey = f => JSON.stringify([f.by, f.station, f.date, f.arrive, f.depart]);

// The button, or null: only while no times are picked, and only for somebody who planned here before.
export function sameButton(app, done) {
  const kept = pastTrips().find(x => app.data.stations.some(s => s.id === x.station && s.status === 'open'));
  if (!kept || app.form.arrive || app.form.depart) return null;
  const way = t(`ways.${WAYS.includes(kept.by) ? kept.by : 'train'}`);
  return el('button', { class: 'same-again', type: 'button', onclick: () => {
    const date = dubaiDate(now()), got = sameAsLast(kept, app.form, app.data.trains, { date, minutes: dubaiMinutes(now(), date) });
    app.form = got.form;
    said = { for: tripKey(app.form), notes: got.notes };
    app.saveForm();
    done();
  } }, icon(WAYS.includes(kept.by) ? kept.by : 'train'), el('span', {}, el('strong', {}, say('title')),
    el('small', {}, [way, ltr(`${clockText(kept.arrive)}–${clockText(kept.depart)}`), kept.people && peopleText(kept.people)].filter(Boolean).join(' · '))));
}

// What had to change, under the times. Nothing when nothing did.
export function sameNote(app) {
  if (!said?.notes.length || said.for !== tripKey(app.form)) return null;
  return el('p', { class: 'small same-note', role: 'status' }, said.notes.map(n => el('span', {}, say(n.key, { was: ltr(n.was), is: ltr(n.is) }))));
}
