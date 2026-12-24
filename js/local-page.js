// For people who live in Liwa (local.html): when to leave home to meet someone off a train, then the train to
// Abu Dhabi and back. All from the timetable; what is typed here stays on this page.
import { el } from './dom.js';
import { drawBack } from './back.js';
import { t, setLanguage, language, dateText, lengthText } from './words.js';
import { isDemo, keepLang, load, started } from './store.js';
import { demoDay, now } from './clock.js';
import { addDays, clockText, dubaiDate, dubaiMinutes, toMinutes } from './time.js';
import { loadData } from './data.js';
import { runsOn, timetable } from './planner.js';
import { RULES } from './rules.js';
import { buildScene, setHour } from './scene.js';

const NIGHT = 240;     // the 00:55 belongs to the night before, so it is nobody's morning train
const SHORTEST = 60;   // less than an hour in the city is no trip
const DAYS = 14, LOOK = 7;

const running = (trains, from, to, date) => trains.filter(x => x.fromStation === from && x.toStation === to && runsOn(x, date))
  .map(x => ({ leaves: toMinutes(x.departs), arrives: toMinutes(x.arrives) })).sort((a, b) => a.leaves - b.leaves);

// One day out of Liwa: { kind: 'same', out, home, leave, back, hours } the first train out and the last one home;
// { kind: 'night', out, leave, home, homeDate } no train back that day (home: null when none is listed);
// { kind: 'gone' } today's trains have left; { kind: 'none' } no timetable. `after`: minutes now, for today.
export function cityDay(trains, date, drive, after = -1) {
  const all = running(trains, 'liwa', 'abu-dhabi', date).filter(x => x.leaves >= NIGHT);
  if (!all.length) return { kind: 'none' };
  const leaveFor = x => x.leaves - RULES.backBefore - drive;
  const out = all.find(x => leaveFor(x) >= after);
  if (!out) return { kind: 'gone' };
  const homes = running(trains, 'abu-dhabi', 'liwa', date).filter(x => x.leaves - out.arrives >= SHORTEST);
  if (homes.length) {
    const home = homes.at(-1);
    return { kind: 'same', out, home, leave: leaveFor(out), back: home.leaves - RULES.backBefore, hours: home.leaves - out.arrives };
  }
  for (let i = 1; i <= LOOK; i++) {
    const homeDate = addDays(date, i), [home] = running(trains, 'abu-dhabi', 'liwa', homeDate);
    if (home) return { kind: 'night', out, leave: leaveFor(out), home, homeDate };
  }
  return { kind: 'night', out, leave: leaveFor(out), home: null, homeDate: null };
}

// The train out just after midnight, for the night of `date`, while you can still get to it: { leaves, arrives, leave } in that
// night's minutes, or null. In the small hours of today it is today's own; otherwise the one after that day.
export function nightTrain(trains, date, drive, after = -1) {
  const small = day => running(trains, 'liwa', 'abu-dhabi', day).find(x => x.leaves < NIGHT);
  const plus = (x, by) => x && { leaves: x.leaves + by, arrives: x.arrives + by, leave: x.leaves + by - RULES.backBefore - drive };
  const soon = after >= 0 && after < NIGHT ? plus(small(date), 0) : null;
  return soon && soon.leave >= after ? soon : plus(small(addDays(date, 1)), 1440) ?? null;
}

// An appointment in Abu Dhabi: { early: minutes between the train in and it, late: minutes between it and being back at the station }.
// Either can be negative: then the train does not work for it.
export const forVisit = (day, at) => ({ early: at - day.out.arrives, late: day.back === undefined ? null : day.back - at });

// The trains into Liwa still to come, and when to leave home to be there as each one gets in.
export const meetTrains = (trains, date, drive, after = -1) => timetable(trains, 'liwa', date).arrive
  .filter(at => at > after).map(at => ({ at, leave: at - drive }));

const $ = id => document.getElementById(id);
const typed = { date: '', drive: 15, visit: '' };
let data = null;
const ltr = minutes => `\u2066${clockText(minutes)}\u2069`;
const clock = minutes => el('span', { dir: 'ltr' }, clockText(minutes));

// Is the train in time for the appointment typed? We know no drive times in the city, so we give the minutes and never say it fits.
function visitWords(day) {
  const at = toMinutes(typed.visit);
  if (at === null) return null;
  const { early, late } = forVisit(day, at), no = early <= 0 || (late !== null && late <= 0);
  const say = early <= 0 ? t('local.visitEarly', { time: clockText(day.out.arrives) })
    : late !== null && late <= 0 ? t('local.visitLate', { time: clockText(day.back) })
      : [t('local.visitBefore', { time: lengthText(early) }), late !== null && t('local.visitAfter', { time: lengthText(late) })].filter(Boolean).join(' ');
  return el('p', { class: `local-visit${no ? ' no' : ''}` }, say);
}

function drawResult() {
  const today = dubaiDate(now()), after = typed.date === today ? dubaiMinutes(now(), today) : -1;
  const day = cityDay(data.trains, typed.date, typed.drive, after), meet = meetTrains(data.trains, typed.date, typed.drive, after), late = nightTrain(data.trains, typed.date, typed.drive, after);
  const inTime = late && late.leave >= after;
  const row = (minutes, word, cls = '') => el('li', { class: cls }, el('strong', {}, clock(minutes)), el('span', {}, t(`local.${word}`)));
  const there = day.out && [row(day.leave, 'leaveHome', 'key'), row(day.out.leaves, 'trainOut'), row(day.out.arrives, 'inCity')];
  const say = { same: () => t('local.same', { time: lengthText(day.hours) }), night: () => t('local.night'), gone: () => t(inTime ? 'local.goneDay' : 'local.gone'), none: () => t('local.none') };
  $('trip').hidden = false;
  $('visit-form').hidden = !there; // no train to be in time for
  $('city').replaceChildren(...[
    el('p', { class: `local-say ${day.kind}` }, say[day.kind]()),
    there && visitWords(day),
    there && el('ol', { class: 'local-line' }, there,
      day.kind === 'same' && [row(day.back, 'beBack', 'key'), row(day.home.leaves, 'lastHome'), row(day.home.arrives, 'inLiwa')]),
    day.kind === 'night' && el('p', {}, day.home ? t('local.nextHome', { date: dateText(day.homeDate), leaves: clockText(day.home.leaves), arrives: clockText(day.home.arrives) }) : t('local.noHome')),
    inTime && el('p', { class: 'local-late' }, t('local.late', { leaves: clockText(late.leaves), arrives: clockText(late.arrives), leave: clockText(late.leave) })),
    there && el('p', { class: 'quiet' }, t('local.where')),
  ].filter(Boolean));
  $('meet').replaceChildren(...[
    el('h2', {}, t('local.meetTitle')),
    meet.length ? el('ul', { class: 'local-meet' }, meet.map(m => el('li', {}, t('local.meetLeave', { train: ltr(m.at), time: ltr(m.leave) }))))
      : el('p', {}, t('local.meetNone')),
    meet.length > 0 && el('p', { class: 'quiet' }, t('local.meetNote')),
  ].filter(Boolean));
  $('foot').replaceChildren(el('p', {}, el('a', { class: 'link', href: `car.html?lang=${language()}` }, t('car.home'))), el('p', {}, t('local.check'), ' ', el('a', { class: 'link', href: `tel:${String(data.railPhone ?? '8007245').replace(/\s/g, '')}`, dir: 'ltr' }, data.railPhone ?? '800 7245')));
}

function draw() {
  const html = document.documentElement;
  html.lang = language();
  html.dir = language() === 'ar' ? 'rtl' : 'ltr';
  document.title = `${t('local.title')} · ${t('appName')}`;
  drawBack($('brand').parentNode, './');
  $('brand').querySelector('span').textContent = t('appName');
  const other = language() === 'en' ? 'ar' : 'en';
  Object.assign($('lang'), { textContent: other === 'ar' ? 'عربي' : 'EN', lang: other, title: t('otherLanguage') });
  for (const key of ['title', 'lede']) $(key).textContent = t(`local.${key}`);
  $('date-label').textContent = t('day');
  $('city-title').textContent = t('local.cityTitle');
  $('visit-label').textContent = t('local.visit');
  $('drive-label').textContent = t('local.drive');
  const today = dubaiDate(now());
  typed.date ||= today;
  $('date').replaceChildren(...Array.from({ length: DAYS }, (_, i) => addDays(today, i)).map(d => el('option', { value: d, selected: d === typed.date }, d === today ? t('today', { date: dateText(d, language(), false) }) : dateText(d))));
  $('drive').replaceChildren(...Array.from({ length: 24 }, (_, i) => 5 * i + 5).map(n => el('option', { value: String(n), selected: n === typed.drive }, t('door.minutes', { n }))));
  if (data) drawResult();
}

if (globalThis.document) {
  if (isDemo) demoDay();
  setLanguage(new URLSearchParams(location.search).get('lang') ?? load('lang') ?? (navigator.language?.startsWith('ar') ? 'ar' : 'en'));
  $('lang').addEventListener('click', () => { setLanguage(language() === 'en' ? 'ar' : 'en'); keepLang(language()); draw(); });
  $('form').addEventListener('input', () => { Object.assign(typed, { date: $('date').value, drive: Number($('drive').value) }); if (data) drawResult(); });
  $('visit-form').addEventListener('input', () => { typed.visit = $('visit').value; if (data) drawResult(); });
  for (const id of ['form', 'visit-form']) $(id).addEventListener('submit', event => event.preventDefault());
  buildScene($('view'));
  setHour($('view'), 8);
  draw();
  started();
  loadData().then(d => {
    data = d;
    // today's last train is in: tomorrow's are the ones to meet
    const today = dubaiDate(now()), left = (date, after = -1) => meetTrains(d.trains, date, typed.drive, after).length > 0;
    if (typed.date === today && !left(today, dubaiMinutes(now(), today)) && left(addDays(today, 1))) typed.date = addDays(today, 1);
    draw(); document.body.dataset.ready = 'true'; }, () => { $('status').textContent = t('gaps.failed'); });
}
