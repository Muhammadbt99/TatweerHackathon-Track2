// For businesses (business.html): when train visitors are in Liwa, and about how many, for the next
// two weeks. Nothing to set up and nothing typed in: the trains come from the timetable (refreshed every
// day from Etihad Rail's own feed when the site is published), the weather from Open-Meteo, the
// holidays and school breaks from data/calendar.json. The numbers: js/visitors.js says where they come from.
import { el, icon } from './dom.js';
import { t, pick, setLanguage, language, dateText } from './words.js';
import { load, save, started } from './store.js';
import { now } from './clock.js';
import { loadData } from './data.js';
import { addDays, clockText, dubaiDate } from './time.js';
import { dayShare, dayVisitors, perTrain, RUNS, STEP, weekAverage, weekdayShare } from './visitors.js';
import { dayReasons, liwaWeather } from './busy.js';
import { buildScene, setHour } from './scene.js';

const $ = id => document.getElementById(id);
const DAYS = 14;
let data = null, riders = null, calendar = null, weather = {}, picked = null;
const worked = new Map();

const number = n => n.toLocaleString(language() === 'ar' ? 'ar-AE-u-nu-latn' : 'en-GB');
const hour = at => clockText(at % 1440);

function dayFacts(date) {
  const fest = data.places.find(p => p.kind === 'festival' && p.validFrom && p.validTo);
  const reasons = dayReasons({ date, calendar, festival: fest && { from: fest.validFrom, to: fest.validTo }, weather: weather[date] ?? null });
  reasons.before = weather[addDays(date, -1)] ?? null; // yesterday's rain sends some people today
  const peak = reasons.some(r => r.key === 'weekend' || r.key === 'holiday');
  const share = dayShare(reasons, riders);
  const heat = weather[date]?.max ?? null;
  const key = `${date}|${share}|${heat}`; // worked out once: tapping a day only redraws
  if (!worked.has(key)) worked.set(key, dayVisitors({ trains: data.trains, date, riders, peak, share, heat }));
  const visitors = worked.get(key);
  return { date, reasons, visitors };
}

// Each day against the others in the two weeks, so the tiles tell days apart: more than 8% above the
// middle day is busier, more than 8% below is quieter. Days with no trains stay "No trains".
function compared(days) {
  const counts = days.filter(d => d.visitors.arrive.length).map(d => d.visitors.about).sort((a, b) => a - b);
  const middle = counts[Math.floor(counts.length / 2)] ?? 0;
  return days.map(d => ({ ...d, look: !d.visitors.arrive.length ? 'none'
    : d.visitors.about > middle * 1.08 ? 'busier' : d.visitors.about < middle * 0.92 ? 'quieter' : 'usual' }));
}

function drawDays(days) {
  $('days').replaceChildren(...days.map(d => el('li', {}, el('button', {
    type: 'button', class: `biz-tile ${d.look}`, 'aria-pressed': String(d.date === picked),
    onclick: () => { picked = d.date; draw(); },
  }, el('span', { class: 'biz-when' }, dateText(d.date)),
  el('strong', {}, d.visitors.arrive.length ? `~${number(d.visitors.about)}` : '–'),
  el('span', { class: 'biz-look' }, t(`biz.look.${d.look}`)),
  weather[d.date] && el('span', { class: 'biz-weather' }, `${weather[d.date].max}°${weather[d.date].rain >= 1 ? ' ☂' : ''}`)))));
}

// What to do about it: when to open, when to have the most staff, a quieter stretch to restock, and the last
// train home. All from the hour-by-hour estimate and the timetable: nothing new is assumed.
function dayPlan(v) {
  if (!v.arrive.length) return [];
  const open = v.hours.filter(h => h.about > 0);
  const stretch = (pick, around) => { // the run of hours that pass `pick`, around one hour
    let from = v.hours.indexOf(around), to = from;
    while (from > 0 && pick(v.hours[from - 1])) from--;
    while (to < v.hours.length - 1 && pick(v.hours[to + 1])) to++;
    return { from: v.hours[from].at, to: v.hours[to].at + STEP };
  };
  const plan = [{ key: 'open', time: v.arrive[0] }];
  plan.push({ key: 'staff', ...stretch(h => h.about >= v.busiest.about * 0.7, v.busiest), n: v.busiest.about });
  const calm = open.find(h => h.at < v.busiest.at && h.about <= v.busiest.about * 0.4);
  if (calm) plan.push({ key: 'calm', ...stretch(h => h.about > 0 && h.about <= v.busiest.about * 0.4 && h.at < v.busiest.at, calm) });
  plan.push({ key: 'last', time: v.home.at(-1) });
  return plan;
}

function drawDay(d) {
  const v = d.visitors;
  const top = Math.max(1, ...v.hours.map(h => h.high));
  const why = r => (r.name ? pick(r.name) : t(`busy.${r.key}`, { max: r.max }));
  $('day').replaceChildren(
    el('h2', {}, dateText(d.date)),
    ...(v.arrive.length === 0 ? [el('p', { class: 'biz-big' }, t('biz.noTrains'))] : [
      el('p', { class: 'biz-big' }, t('biz.about', { n: number(v.about) })),
      el('p', { class: 'biz-range' }, t('biz.range', { low: number(v.low), high: number(v.high) }), ' · ', t('biz.full', { n: Math.round(v.share * 100) })),
      el('ol', { class: 'biz-plan', 'aria-label': t('biz.planTitle') }, dayPlan(v).map(s => el('li', { class: `biz-do ${s.key}` },
        t(`biz.do.${s.key}`, { time: hour(s.time ?? 0), from: hour(s.from ?? 0), to: hour(s.to ?? 0), n: number(s.n ?? 0) })))),
      el('p', { class: 'biz-small' }, v.peak ? t('biz.peak', { trains: v.arrive.length }) : t('biz.upTo', { n: number(v.upTo), trains: v.arrive.length })),
      el('ul', { class: 'busy-why' }, d.reasons.map(r => el('li', { class: r.up ? 'up' : 'down' }, icon(r.up ? 'up' : 'down'), why(r)))),
      el('h3', {}, t('biz.byHour')),
      el('ol', { class: 'biz-hours', 'aria-label': t('biz.byHour') }, v.hours.map(h => el('li', {
        class: h === v.busiest ? 'peak' : '', title: `${hour(h.at)}: ~${number(h.about)} (${number(h.low)}–${number(h.high)})`,
      }, el('span', { class: 'sr' }, `${hour(h.at)}: ~${number(h.about)}`),
      el('span', { class: 'spread', style: `--h:${h.high / top}`, 'aria-hidden': 'true' }),
      el('span', { class: 'bar', style: `--h:${h.about / top}; --t:${h.about / top}`, 'aria-hidden': 'true' }),
      v.arrive.some(a => a > h.at - STEP && a <= h.at) && el('span', { class: 'came', 'aria-hidden': 'true' }, icon('train')), el('span', { class: 'hour' }, h.at % 180 === 0 ? hour(h.at) : '')))),
      el('h3', {}, t('biz.arrivals')),
      el('p', { class: 'biz-confirmed' }, icon('check'), t('biz.confirmed')),
      el('ol', { class: 'biz-arrivals' }, v.byTrain.map(x => el('li', {},
        el('strong', {}, hour(x.at)), el('span', {}, t('biz.onTrain', { n: number(x.about) }))))),
      el('p', { class: 'biz-trains' }, t('biz.trainsHome', { times: v.home.map(hour).join(' · ') })),
    ]));
}

function draw() {
  if (!data) return;
  const today = dubaiDate(now());
  const days = compared(Array.from({ length: DAYS }, (_, i) => dayFacts(addDays(today, i))));
  picked ??= today;
  drawDays(days);
  drawDay(days.find(d => d.date === picked) ?? days[0]);
}

function drawWords() {
  const html = document.documentElement;
  html.lang = language();
  html.dir = language() === 'ar' ? 'rtl' : 'ltr';
  document.title = `${t('biz.pageTitle')} · ${t('appName')}`;
  $('brand').querySelector('span').textContent = t('appName');
  const other = language() === 'en' ? 'ar' : 'en';
  Object.assign($('lang'), { textContent: other === 'ar' ? 'عربي' : 'EN', lang: other, title: t('otherLanguage') });
  for (const [id, key] of [['kicker', 'kicker'], ['title', 'title'], ['lede', 'lede'], ['how-title', 'howTitle']]) $(id).textContent = t(`biz.${key}`);
  $('how').replaceChildren(...(riders ? [
    t('biz.how1', { tickets: number(riders.tickets), days: riders.ticketDays, trains: riders.networkTrainsPerDay, each: perTrain(riders) }),
    t('biz.how2', { seats: riders.seats, week: Math.round(100 * weekAverage(riders)), weekday: Math.round(100 * weekdayShare(riders)) }),
    t('biz.howPeak'),
    t('biz.how3', { runs: RUNS }),
    t('biz.howSchool', { n: Math.round((riders.assumptions.school - 1) * 100) }),
    t('biz.howWeather', { best: riders.assumptions.bestTemperature }),
    t('biz.howRain'),
    t('biz.howFriday'),
    t('biz.howSwing', { n: Math.round(riders.assumptions.daySwing * 100) }),
    t('biz.howFestival', { daily: number(Math.round(riders.festival.visitors / riders.festival.days / 100) * 100), seats: number(4 * riders.seats) }),
    t('biz.how4'),
  ] : []).map(x => el('li', {}, x)));
  $('foot').replaceChildren();
  draw();
}

// No forecast (offline, or Open-Meteo down): say so, as the numbers then leave the weather out.
const noteWeather = () => { $('status').textContent = Object.keys(weather).length ? '' : t('biz.noWeather'); };

async function start() {
  const wanted = new URLSearchParams(location.search).get('lang');
  setLanguage(wanted ?? load('lang') ?? (navigator.language?.startsWith('ar') ? 'ar' : 'en'));
  $('lang').addEventListener('click', () => {
    setLanguage(language() === 'en' ? 'ar' : 'en');
    save('lang', language());
    drawWords();
    $('lang').focus();
  });
  buildScene($('view'));
  setHour($('view'), 16.5); // late afternoon, when the trains come in
  drawWords();
  started();
  $('status').textContent = t('gaps.working');
  const json = name => fetch(`data/${name}.json`).then(r => r.json());
  try {
    [data, riders, calendar] = await Promise.all([loadData(), json('riders'), json('calendar')]);
  } catch {
    $('status').textContent = t('gaps.failed');
    return;
  }
  // draw at once with the last forecast this browser saw, then again if the new one differs
  weather = load('weather') ?? {};
  drawWords();
  document.body.dataset.ready = 'true'; // for the demo and the browser tests
  liwaWeather(calendar).then(w => {
    const changed = JSON.stringify(w) !== JSON.stringify(weather);
    if (Object.keys(w).length) { weather = w; save('weather', w); }
    if (changed) draw();
    noteWeather();
  });
}

start();
