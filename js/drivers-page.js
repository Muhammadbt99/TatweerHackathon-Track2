// For taxi drivers (drivers.html): every train into Liwa still to come, how many people asked for a ride off it,
// and when to leave to be there as it gets in. Many drivers come from Madinat Zayed, about 65 km away, so a train
// nobody asked for is shown too. Nothing is asked of the driver: what is typed here stays on this page.
import { el, icon } from './dom.js';
import { drawBack } from './back.js';
import { t, setLanguage, language, dateText } from './words.js';
import { isDemo, keepLang, load, started } from './store.js';
import { now } from './clock.js';
import { addDays, clockText, dubaiDate, dubaiMinutes } from './time.js';
import { loadData } from './data.js';
import { timetable } from './planner.js';
import { exampleTrips, myRides, rideList, withMine } from './any-ride.js';
import { EXAMPLE_ASKS, askFeed, carsText, driverRows } from './ride-asks.js';
import { peopleText } from './words.js';
import { buildScene, setHour } from './scene.js';

const $ = id => document.getElementById(id);
const LTR = minutes => `\u2066${clockText(minutes)}\u2069`;
let data = null, feed = null, drive = 60, share = null;

const today = () => (isDemo ? EXAMPLE_ASKS[0].date : dubaiDate(now()));
const minutesNow = () => (isDemo ? 0 : dubaiMinutes(now(), today())); // the example's whole day is still to come

// One day's trains as text, for a drivers' WhatsApp group.
function message(date, rows, state) {
  return [`${t('drivers.title')}: ${dateText(date)}`, isDemo && t('wish.example'), t('drivers.trains'),
    ...(rows.some(r => r.people) ? rows.map(r => `${LTR(r.train)}: ${r.people ? `${peopleText(r.people)}, ${carsText(r.cars)}` : t('rideAsk.nobody')}`)
      : [`${rows.map(r => LTR(r.train)).join(' · ')}: ${t('rideAsk.nobody')}`]),
    state.at && !isDemo && t('rideAsk.checked', { time: LTR(dubaiMinutes(state.at, dubaiDate(state.at))) }), t('drivers.not'),
    new URL(`drivers.html?lang=${language()}`, location.href).href].filter(Boolean).join('\n');
}

function drawList() {
  if (!data || !feed) return;
  const { answer, at, stale } = feed, first = today();
  // tonight's trains, or tomorrow's once they are all in
  const day = [first, addDays(first, 1)].map(date => ({ date, rows: driverRows(answer?.rides, data.trains, date, date === first ? minutesNow() : 0) })).find(d => d.rows.length) ?? { date: first, rows: [] };
  share = answer ? () => message(day.date, day.rows, feed) : null;
  const leave = r => { const m = r.train - drive; return m < 0 ? null : day.date === first && m < minutesNow() ? t('drivers.late') : t('drivers.leave', { time: LTR(m) }); };
  const none = answer && day.rows.length > 0 && !day.rows.some(r => r.people); // said once, not on every train
  $('trains').replaceChildren(...[
    el('h2', {}, t('drivers.trains')),
    el('p', { class: 'driver-date' }, dateText(day.date)),
    isDemo && el('p', { class: 'demo-tag' }, t('wish.example')),
    answer && !isDemo && el('p', { class: `ride-checked${stale ? ' stale' : ''}` }, t(stale ? 'rideAsk.stale' : 'rideAsk.checked', { time: LTR(dubaiMinutes(at, dubaiDate(at))) })),
    !answer && el('p', { class: 'ride-checked stale' }, t('drivers.offline')),
    none && el('p', { class: 'driver-none' }, t('rideAsk.nobody')),
    day.rows.length ? el('ol', { class: `driver-trains${none || !answer ? ' slim' : ''}` }, day.rows.map(r => el('li', { class: r.people ? 'asked' : '' },
      el('strong', { dir: 'ltr' }, clockText(r.train)),
      answer && !none && el('span', { class: 'driver-who' }, r.people ? peopleText(r.people) : t('rideAsk.nobody')),
      r.people > 0 && el('span', { class: 'driver-cars' }, carsText(r.cars)),
      el('span', { class: 'driver-leave' }, leave(r))))) : el('p', {}, t('rideAsk.noTrains')),
    el('p', { class: 'quiet' }, t('drivers.not')),
    answer && day.rows.length > 0 && el('button', { type: 'button', class: 'driver-share', onclick: send }, icon('share'), t('drivers.share')),
  ].filter(Boolean));
  // rides from anywhere else; no list at all when nobody asked
  const trips = isDemo ? withMine(exampleTrips(first), myRides()) : answer?.trips;
  $('rides').replaceChildren(...[data.pickups.length > 0 && rideList(trips, data.pickups, { day: day.date })].filter(Boolean));
  const home = timetable(data.trains, 'liwa', day.date).home.filter(m => day.date !== first || m >= minutesNow());
  $('home').replaceChildren(...(home.length ? [el('h2', {}, t('drivers.homeTitle')), el('p', { class: 'driver-home' }, home.map(LTR).join(' · ')), el('p', { class: 'quiet' }, t('drivers.homeWhy'))] : []));
}

// The phone's own share sheet, or WhatsApp. We send nothing ourselves.
async function send() {
  const text = share?.();
  if (!text) return;
  if (navigator.share) { try { await navigator.share({ text }); return; } catch (error) { if (error?.name === 'AbortError') return; } }
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
}

function draw() {
  const html = document.documentElement, other = language() === 'en' ? 'ar' : 'en';
  html.lang = language();
  html.dir = language() === 'ar' ? 'rtl' : 'ltr';
  document.title = `${t('drivers.title')} · ${t('appName')}`;
  drawBack($('brand').parentNode, './');
  $('brand').querySelector('span').textContent = t('appName');
  Object.assign($('lang'), { textContent: other === 'ar' ? 'عربي' : 'EN', lang: other, title: t('otherLanguage') });
  for (const key of ['title', 'lede']) $(key).textContent = t(`drivers.${key}`);
  $('drive-label').textContent = t('drivers.drive');
  $('drive').replaceChildren(...Array.from({ length: 18 }, (_, i) => 5 * i + 5).map(n => el('option', { value: String(n), selected: n === drive }, t('door.minutes', { n }))));
  drawList();
}

setLanguage(new URLSearchParams(location.search).get('lang') ?? load('lang') ?? (navigator.language?.startsWith('ar') ? 'ar' : 'en'));
$('lang').addEventListener('click', () => { setLanguage(language() === 'en' ? 'ar' : 'en'); keepLang(language()); draw(); });
$('drive').addEventListener('change', () => { drive = Number($('drive').value); drawList(); });
buildScene($('view'));
setHour($('view'), 18);
draw();
started();
loadData().then(d => {
  data = d;
  const look = askFeed(state => { feed = state; drawList(); document.body.dataset.ready = 'true'; });
  look();
  if (!isDemo) setInterval(() => { if (!document.hidden) look(); }, 60_000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !isDemo) look(); }); // back from the map: look again
}, () => { $('status').textContent = t('gaps.failed'); });
