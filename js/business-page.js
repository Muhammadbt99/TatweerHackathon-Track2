// For businesses (business.html): when the trains come in and which hours are likely busy, for the next
// two weeks. Nothing to set up and nothing typed in: the trains come from the timetable (refreshed every
// day from Etihad Rail's own feed when the site is published), the weather from Open-Meteo, the
// holidays and school breaks from data/calendar.json. The numbers: js/visitors.js says where they come from.
import { el, icon } from './dom.js';
import { drawBack } from './back.js';
import { counted, t, pick, setLanguage, language, dateText } from './words.js';
import { keepLang, load, save, started, isDemo } from './store.js';
import { demoDay, now } from './clock.js';

if (isDemo) demoDay(); // the same day as the visitor's phone
import { loadData } from './data.js';
import { addDays, clockText, dubaiDate, dubaiMinutes } from './time.js';
import { STEP } from './visitors.js';
import { liwaWeather } from './busy.js';
import { expectDay } from './expect.js';
import { buildScene, setHour } from './scene.js';
import { getWishes, wishBoard } from './wishes.js';
import { askBoard, askFeed } from './ride-asks.js';
import { goalLink } from './goal.js';
import { isSight } from './planner.js';
import { giveCalendar, trainsFile, TRAIN_ALARM } from './ics.js';

const $ = id => document.getElementById(id);
const DAYS = 14;
let data = null, riders = null, calendar = null, weather = {}, picked = null;
let wishes; // what visitors could not find: undefined while loading, null if it could not load
let calMade = false; // the weather can redraw the card just after the tap: "Done" has to stay
const CAL_DAYS = 7; // a week of reminders: enough to plan, not a flood
let asks; // rides wanted, for drivers: the same three states

const number = n => n.toLocaleString(language() === 'ar' ? 'ar-AE-u-nu-latn' : 'en-GB');
const hour = at => clockText(at % 1440);

const dayFacts = date => expectDay({ data, riders, calendar, weather, date });

function drawDays(days) {
  const at = [...$('days').children].findIndex(li => li.contains(document.activeElement)); // the tiles are drawn anew: keep the keyboard where it was
  $('days').replaceChildren(...days.map(d => el('li', {}, el('button', {
    type: 'button', class: 'biz-tile', 'aria-pressed': String(d.date === picked),
    onclick: () => { picked = d.date; draw(); },
  }, el('span', { class: 'biz-when' }, dateText(d.date)),
  el('strong', {}, d.visitors.arrive.length ? counted('trains', d.visitors.arrive.length) : '–')))));
  if (at >= 0) $('days').children[at]?.querySelector('button').focus({ preventScroll: true });
}

// What the timetable says about a day: the trains, and the seats on them. How many people get off at Liwa, nobody publishes.
const seats = v => t('biz.seats', { trains: counted('trains', v.arrive.length), seats: number(v.upTo) });

// The last day our timetable covers. After it we do not know, which is not the same as no trains.
const lastKnown = () => data.trains.filter(x => x.toStation === 'liwa').reduce((last, x) => (x.validTo > last ? x.validTo : last), '');

// The chart is one line on a phone until it is opened, and open on a wide screen, where there is room beside it.
let hourly = matchMedia('(min-width: 900px)').matches;

function drawDay(d) {
  const v = d.visitors;
  const top = Math.max(1, ...v.hours.map(h => h.about));
  const why = r => (r.name ? pick(r.name) : t(`busy.${r.key}`, { max: r.max }));
  // the half hour we are in right now, when the chart is for today (minutes since this date's midnight)
  const at = dubaiMinutes(now(), d.date);
  const current = v.hours.find(h => at >= h.at && at < h.at + STEP);
  $('day').replaceChildren(
    el('h2', {}, dateText(d.date)),
    ...(v.arrive.length === 0 ? [el('p', { class: 'biz-big' }, t(d.date > lastKnown() ? 'biz.noTimesDay' : 'biz.noTrains'))] : [
      el('p', { class: 'biz-big' }, t('biz.busiest', { time: `\u2066${hour(v.busiest.at)}\u2069` })),
      el('p', { class: 'biz-seats' }, `${seats(v)}. ${t('biz.unknown')}`),
      el('ol', { class: 'biz-plan' }, el('li', { class: 'biz-do open' }, t('biz.trainsIn', { times: v.arrive.map(hour).join(' · ') })),
        el('li', { class: 'biz-do last' }, t('biz.shareHome', { time: hour(v.home.at(-1)) }))),
      el('details', { class: 'biz-hourly', open: hourly }, el('summary', { onclick: event => { hourly = !event.currentTarget.parentNode.open; } }, t('biz.byHour')),
      el('ul', { class: 'busy-why' }, d.reasons.map(r => el('li', { class: r.up ? 'up' : 'down' }, icon(r.up ? 'up' : 'down'), why(r)))),
      el('ol', { class: 'biz-hours', 'aria-label': t('biz.byHour') }, v.hours.map(h => el('li', {
        class: [h === v.busiest && 'peak', h === current && 'now'].filter(Boolean).join(' '),
      }, el('span', { class: 'sr' }, `${hour(h.at)}: ${t(`biz.level.${level(h, v)}`)}${h === current ? ` (${t('biz.nowTag')})` : ''}`),
      h === current && el('span', { class: 'now-tag', style: `--h:${h.about / top}`, 'aria-hidden': 'true' }, t('biz.nowTag')),
      el('span', { class: 'col', style: `--h:${h.about / top}; --t:${h.about / top}`, 'aria-hidden': 'true' }),
      v.arrive.some(a => a > h.at - STEP && a <= h.at) && el('span', { class: 'came', 'aria-hidden': 'true' }, icon('train')), el('span', { class: 'hour' }, h.at % 180 === 0 ? hour(h.at) : ''))))),
      el('div', { class: 'biz-keep' },
        el('button', { type: 'button', class: 'biz-share', onclick: () => share(d) }, icon('share'), t('biz.share'))),
    ]));
}

// An hour beside the day's busiest one: a shape, not a count.
const level = (h, v) => (h.about === 0 ? 'none' : h.about >= v.busiest.about * 0.7 ? 'busy' : h.about <= v.busiest.about * 0.4 ? 'quiet' : 'some');

// The day as plain words, to send on WhatsApp or anywhere the phone's share sheet goes. Nothing is sent by us.
export function shareText(d, link) {
  const v = d.visitors;
  return [
    `${dateText(d.date)}: ${seats(v)}`,
    t('biz.trainsIn', { times: v.arrive.map(hour).join(' · ') }),
    t('biz.shareHome', { time: hour(v.home.at(-1)) }),
    link,
  ].join('\n');
}

async function share(d) {
  const text = shareText(d, location.href.split('#')[0]);
  if (navigator.share) {
    try { await navigator.share({ text }); return; } catch (e) { if (e?.name === 'AbortError') return; }
  }
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
}

// One A4 sheet of the two weeks for a counter wall: each day, its seats and its trains.
function drawPaper(days) {
  $('paper').replaceChildren(
    el('h2', {}, `${t('biz.paperTitle')} · ${t('appName')}`),
    el('table', {},
      el('thead', {}, el('tr', {}, ...['paperDay', 'paperSeats', 'paperIn', 'paperHome'].map(k => el('th', {}, t(`biz.${k}`))))),
      el('tbody', {}, days.map(d => {
        const v = d.visitors;
        return el('tr', {},
          el('td', {}, dateText(d.date)),
          el('td', {}, v.arrive.length ? number(v.upTo) : '–'),
          el('td', {}, v.arrive.map(hour).join(' · ') || '–'),
          el('td', {}, v.home.length ? hour(v.home.at(-1)) : '–'));
      }))),
    el('p', {}, t('biz.paperNote')));
}

// Folded: the three sheets to print, and the week's trains into the phone's own calendar, with an alarm before each.
// The calendar file is made on the phone, nothing is sent.
function printAndRemind(days) {
  const trains = days.slice(0, CAL_DAYS).flatMap(d => d.visitors.byTrain.map(x => ({ date: d.date, at: x.at })))
    .filter(x => x.at > dubaiMinutes(now(), x.date)); // not the ones that have already come in today
  const said = el('p', { class: 'cal-said', role: 'status' }, calMade ? t('trainCal.made') : '');
  const place = t('trainCal.place', { station: pick(data.stations.find(s => s.id === 'liwa').name) });
  return el('details', { class: 'biz-wishes', id: 'print-remind', open: Boolean($('print-remind')?.open) },
    el('summary', {}, el('h2', {}, t('trainCal.title'))),
    el('div', { class: 'biz-keep' },
      el('a', { class: 'door-link', href: `today.html?lang=${language()}` }, icon('print'), t('frontDesk.link')),
      el('a', { class: 'door-link', href: `door.html?lang=${language()}` }, icon('print'), t('door.link')),
      el('button', { type: 'button', class: 'biz-print-it', onclick: () => window.print() }, icon('print'), t('biz.print'))),
    ...(trains.length ? [el('p', { class: 'quiet cal-why' }, t('trainCal.lede', { min: TRAIN_ALARM })),
      el('div', { class: 'biz-keep' }, el('button', { type: 'button', class: 'biz-share', onclick: () => {
        const saved = giveCalendar(trainsFile({ trains, station: 'liwa', place, made: now(), lang: language() }), `qadimoon-trains-${days[0].date}.ics`);
        calMade = saved;
        said.textContent = saved ? t('trainCal.made') : '';
      } }, icon('clock'), t('trainCal.button'))), said] : []));
}

// Every place in the app has its own link (js/goal.js). The owner posts it where their customers already look.
let mine = '';
function linkCard() {
  const places = data.places.filter(p => p.status !== 'closed' && !isSight(p) && p.kind !== 'festival' && !(p.validTo < dubaiDate(now())));
  const out = el('div', { class: 'own-out', 'aria-live': 'polite' });
  const show = () => {
    const place = places.find(p => p.id === mine);
    if (!place) { out.replaceChildren(); return; }
    const station = data.stations.find(s => s.id === place.nearestStation), url = goalLink(place.id, location.href);
    const text = `${['en', 'ar'].map(lang => t('ownLink.post', { place: pick(place.name, lang), station: pick(station.name, lang) }, lang)).join('\n')}\n${url}`;
    const said = el('p', { class: 'cal-said', role: 'status' });
    const copy = async what => { try { await navigator.clipboard.writeText(what); said.textContent = t('copied'); } catch { prompt('', what); } };
    out.replaceChildren(el('p', { class: 'own-post', dir: 'auto' }, text),
      el('div', { class: 'biz-keep' },
        el('button', { type: 'button', class: 'biz-share', onclick: () => copy(text) }, icon('share'), t('ownLink.copy')),
        el('button', { type: 'button', class: 'biz-print-it', onclick: () => copy(url) }, t('ownLink.copyLink')),
        el('a', { class: 'door-link', href: url, target: '_blank', rel: 'noopener' }, t('ownLink.see'))), el('p', { class: 'quiet' }, t('ownLink.tip')), said);
  };
  const choose = el('select', { id: 'own-place', onchange: () => { mine = choose.value; show(); } },
    el('option', { value: '' }, t('ownLink.choose')), places.map(p => el('option', { value: p.id, selected: p.id === mine }, pick(p.name))));
  show();
  return el('section', { class: 'biz-wishes own-link', 'aria-labelledby': 'own-title' }, el('h2', { id: 'own-title' }, t('ownLink.title')),
    el('p', { class: 'quiet' }, t('ownLink.lede')), el('label', { htmlFor: 'own-place' }, t('ownLink.label')), choose, out);
}

function draw() {
  if (!data) return;
  if ($('own').dataset.lang !== language()) { $('own').dataset.lang = language(); $('own').replaceChildren(linkCard()); } // only for the language: a choice stays

  const today = dubaiDate(now());
  const days = Array.from({ length: DAYS }, (_, i) => dayFacts(addDays(today, i)));
  picked ??= today;
  const none = today > lastKnown(); // no timetable at all: one sentence, not fourteen dashes
  $('days').hidden = none;
  drawDays(none ? [] : days);
  if (none) $('day').replaceChildren(el('p', { class: 'biz-big' }, t('biz.noTimes')));
  else drawDay(days.find(d => d.date === picked) ?? days[0]);
  drawPaper(days);
  const cal = [language(), days[0].date, Object.keys(weather).length].join(); // only when it changes, so the focus stays on the button
  if ($('calendar').dataset.key !== cal) { $('calendar').dataset.key = cal; $('calendar').replaceChildren(printAndRemind(days)); }
  if (asks !== undefined) drawAsks();
  $('wishes').replaceChildren(...(wishes?.wishes?.length ? [wishBoard(wishes, data.stations)] : []));
}

// Who is welcoming? A place has this page; a taxi and a host each have their own.
function drawWho() {
  const to = page => `${page}?${isDemo ? 'demo=1&' : ''}lang=${language()}`;
  $('who').replaceChildren(...[['place', 'shop', '#days'], ['taxi', 'car', to('drivers.html')], ['host', 'tour', to('together.html')]]
    .map(([key, name, href]) => el('a', { href, 'aria-current': key === 'place' ? 'true' : null }, icon(name), el('span', {}, t(`biz.who.${key}`)))));
}

// Rides wanted and things not found: only when there is something to read, or when a link leads there.
const drawAsks = () => $('asks').replaceChildren(...(asks?.answer?.rides?.length || location.hash === '#rides' ? [askBoard(asks, data)] : []));

function drawWords() {
  const html = document.documentElement;
  html.lang = language();
  html.dir = language() === 'ar' ? 'rtl' : 'ltr';
  document.title = `${t('biz.pageTitle')} · ${t('appName')}`;
  drawBack($('brand').parentNode, './');
  $('brand').querySelector('span').textContent = t('appName');
  const other = language() === 'en' ? 'ar' : 'en';
  Object.assign($('lang'), { textContent: other === 'ar' ? 'عربي' : 'EN', lang: other, title: t('otherLanguage') });
  $('title').textContent = t('biz.title');
  drawWho();
  // put your own business in the app: a tester asked for this link from here
  $('list').href = `mine.html?lang=${language()}`;
  $('list').querySelector('strong').textContent = t('biz.listLink');
  $('list').querySelector('small').textContent = t('biz.listWhy');
  // what the app is for, for a cafe: the example first, then how to get it
  $('screen').replaceChildren(el('h2', { id: 'screen-title' }, t('biz.screen')), el('p', {}, t('biz.screenWhy')),
    el('a', { class: 'main', href: `board.html?demo=1&look=owner&from=app&lang=${language()}` }, icon('cafe'), t('biz.screenSee')),
      el('a', { class: 'link', href: `mine.html?for=screen&lang=${language()}` }, t('biz.screenWant')));
  // an estimate, and from what: a tester trusted the numbers because they come from seats and train times
  $('foot').replaceChildren(el('p', { class: 'biz-how' }, t('biz.how')));
  draw();
}

// No forecast (offline, or Open-Meteo down): say so, as the numbers then leave the weather out.
const noteWeather = () => { $('status').textContent = Object.keys(weather).length ? '' : t('biz.noWeather'); };

async function start() {
  const wanted = new URLSearchParams(location.search).get('lang');
  setLanguage(wanted ?? load('lang') ?? (navigator.language?.startsWith('ar') ? 'ar' : 'en'));
  $('lang').addEventListener('click', () => {
    setLanguage(language() === 'en' ? 'ar' : 'en');
    keepLang(language());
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
  getWishes().catch(() => null).then(w => { wishes = w; draw(); });
  const loadAsks = askFeed(state => { asks = state; drawAsks(); });
  if (location.hash === '#own') $('own').scrollIntoView();
  loadAsks().then(() => { if (location.hash === '#rides') document.getElementById('rides')?.scrollIntoView(); });
  if (!isDemo) setInterval(() => { if (!document.hidden) loadAsks(); }, 60_000); // a driver can leave the page open
  liwaWeather(calendar).then(w => {
    const changed = JSON.stringify(w) !== JSON.stringify(weather);
    if (Object.keys(w).length) { weather = w; save('weather', w); }
    if (changed) draw();
    noteWeather();
  });
}

start();
