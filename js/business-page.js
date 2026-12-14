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
import { dayVisitors, perTrain } from './visitors.js';
import { dayLook, dayReasons, liwaWeather } from './busy.js';
import { buildScene, setHour } from './scene.js';

const $ = id => document.getElementById(id);
const DAYS = 14;
let data = null, riders = null, calendar = null, weather = {}, picked = null;

const number = n => n.toLocaleString(language() === 'ar' ? 'ar-AE-u-nu-latn' : 'en-GB');
const hour = at => clockText(at % 1440);

function dayFacts(date) {
  const fest = data.places.find(p => p.kind === 'festival' && p.validFrom && p.validTo);
  const reasons = dayReasons({ date, calendar, festival: fest && { from: fest.validFrom, to: fest.validTo }, weather: weather[date] ?? null });
  const peak = reasons.some(r => r.key === 'weekend' || r.key === 'holiday');
  const visitors = dayVisitors({ trains: data.trains, date, riders, peak });
  return { date, reasons, look: visitors.arrive.length ? dayLook(reasons) : 'none', visitors };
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

function drawDay(d) {
  const v = d.visitors;
  const top = Math.max(1, ...v.hours.map(h => h.about));
  const why = r => (r.name ? pick(r.name) : t(`busy.${r.key}`, { max: r.max }));
  $('day').replaceChildren(
    el('h2', {}, dateText(d.date)),
    ...(v.arrive.length === 0 ? [el('p', { class: 'biz-big' }, t('biz.noTrains'))] : [
      el('p', { class: 'biz-big' }, t('biz.about', { n: number(v.about) })),
      el('p', { class: 'biz-small' }, v.peak ? t('biz.peak', { trains: v.arrive.length }) : t('biz.upTo', { n: number(v.upTo), trains: v.arrive.length })),
      el('ul', { class: 'busy-why' }, d.reasons.map(r => el('li', { class: r.up ? 'up' : 'down' }, icon(r.up ? 'up' : 'down'), why(r)))),
      el('dl', { class: 'biz-peaks' },
        el('div', {}, el('dt', {}, t('biz.busiest')), el('dd', {}, hour(v.busiest.at), el('small', {}, t('biz.inLiwa', { n: number(v.busiest.about) })))),
        el('div', {}, el('dt', {}, t('biz.quietest')), el('dd', {}, hour(v.quietest.at), el('small', {}, t('biz.inLiwa', { n: number(v.quietest.about) }))))),
      el('h3', {}, t('biz.byHour')),
      el('ol', { class: 'biz-hours', 'aria-label': t('biz.byHour') }, v.hours.map(h => el('li', {
        class: h === v.busiest ? 'peak' : '', title: `${hour(h.at)}: ~${number(h.about)}`,
      }, el('span', { class: 'bar', style: `--h:${h.about / top}` }), el('span', { class: 'hour' }, h.at % 180 === 0 ? hour(h.at) : '')))),
      el('p', { class: 'biz-trains' }, t('biz.trainsIn', { times: v.arrive.map(hour).join(' · ') }),
        el('br'), t('biz.trainsHome', { times: v.home.map(hour).join(' · ') })),
    ]));
}

function draw() {
  if (!data) return;
  const today = dubaiDate(now());
  const days = Array.from({ length: DAYS }, (_, i) => dayFacts(addDays(today, i)));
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
    t('biz.how2', { seats: riders.seats }),
    t('biz.howPeak'),
    t('biz.how3'),
    t('biz.how4'),
  ] : []).map(x => el('li', {}, x)));
  $('foot').replaceChildren(
    el('a', { class: 'gap-button', href: 'board.html?demo=1' }, t('biz.board')),
    el('a', { class: 'link', href: 'gaps.html' }, t('biz.gaps')),
    el('a', { class: 'link', href: './' }, t('home')));
  draw();
}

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
  $('status').textContent = '';
  drawWords();
  liwaWeather(calendar).then(w => { weather = w; draw(); });
}

start();
