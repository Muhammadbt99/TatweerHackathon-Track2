// Taxis and phone numbers (taxi.html): what a taxi should cost between two places, how long it takes with and without
// traffic, and who to call. The price is ours, from Abu Dhabi's published fares (js/rides.js). We have no live traffic,
// so one tap opens the route in Google Maps, which does. Nothing typed here leaves the phone.
import { el, icon } from './dom.js';
import { drawBack } from './back.js';
import { t, setLanguage, language, phoneShown, pick } from './words.js';
import { keepLang, load, started } from './store.js';
import { now } from './clock.js';
import { DAY, clockText, dubaiDate, dubaiMinutes } from './time.js';
import { loadData } from './data.js';
import { callLink } from './messages.js';
import { runsOn } from './planner.js';
import { carsFor, driveEstimate, driveTime, taxiOf } from './rides.js';
import { EMERGENCY } from './help.js';
import { RULES } from './rules.js';
import { buildScene, setHour } from './scene.js';
import { qrSvg } from './qr.js';

const $ = id => document.getElementById(id);
const query = new URLSearchParams(location.search);
const LTR = text => `\u2066${text}\u2069`;
const FROM_ABROAD = '+97124186000', SUPPORT = '800850'; // admobility.gov.ae, read 25 December 2026 (docs/sources.md, adm-taxi)
let data = null, places = [];
const form = { from: query.get('from') ?? 'liwa', to: query.get('to') ?? 'tal-moreeb', at: null, people: Number(query.get('people')) || 2 };

const routeLink = (a, b) => `https://www.google.com/maps/dir/?api=1&origin=${a.lat},${a.lon}&destination=${b.lat},${b.lon}&travelmode=driving`;
const call = (phone, shown = phoneShown(phone)) => el('a', { class: 'taxi-call', href: callLink(phone) }, icon('phone'), el('span', { dir: 'ltr' }, shown));
const callTaxi = () => {
  const { phone } = taxiOf(data.rides, 'liwa');
  return el('a', { class: 'taxi-call', href: callLink(phone) }, icon('phone'), el('span', {}, t('taxi.call', { phone: LTR(phoneShown(phone)) })));
};

// A card to hold up to the driver: the place in Arabic and in English, and its map to scan. It needs no internet.
const nameIn = (p, lang) => p.stop ? t('taxi.station', { name: p.name[lang] }, lang) : p.name[lang];
function drawCard() {
  const to = places.find(p => p.id === form.to), map = `https://www.google.com/maps/dir/?api=1&destination=${to.lat},${to.lon}`;
  $('driver').setAttribute('aria-label', t('taxi.show'));
  $('driver').replaceChildren(
    ...['ar', 'en'].map(lang => el('div', { lang, dir: lang === 'ar' ? 'rtl' : 'ltr' }, el('p', {}, t('taxi.please', {}, lang)), el('strong', {}, nameIn(to, lang)))),
    el('figure', {}, qrSvg(map, t('taxi.scan')), el('figcaption', {}, el('span', { lang: 'ar', dir: 'rtl' }, t('taxi.scan', {}, 'ar')), el('span', { lang: 'en', dir: 'ltr' }, t('taxi.scan', {}, 'en')))),
    el('button', { type: 'button', onclick: () => $('driver').close() }, t('close')));
}

function drawPrice() {
  const a = places.find(p => p.id === form.from), b = places.find(p => p.id === form.to), trip = { station: 'liwa' };
  const one = driveEstimate(trip, data.rides, data.drives, a.id, b.id, form.at), time = driveTime(data.drives, a.id, b.id);
  const cars = carsFor(form.people, RULES.taxiSeats), dh = n => ({ low: one.low * cars * n, high: one.high * cars * n });
  $('price').replaceChildren(...(one && time ? [
    el('p', { class: 'taxi-dh' }, t('taxi.price', dh(1))),
    el('p', { class: 'taxi-both' }, [cars > 1 && t(cars === 2 ? 'taxi.cars2' : cars <= 10 ? 'taxi.carsFew' : 'taxi.cars', { n: cars }), t('taxi.both', dh(2))].filter(Boolean).join(' · ')),
    el('p', { class: 'taxi-time' }, icon('clock'), t(time.clear === time.slow ? 'taxi.minutes' : 'taxi.time', time)),
    el('div', { class: 'taxi-go' }, callTaxi(),
      el('a', { class: 'taxi-map', href: routeLink(a, b), target: '_blank', rel: 'noopener' }, icon('car'), t('taxi.traffic')),
      el('button', { class: 'taxi-map', type: 'button', 'aria-haspopup': 'dialog', onclick: () => { drawCard(); $('driver').showModal(); $('driver').scrollTop = 0; } }, icon('show'), t('taxi.show'))),
    el('p', { class: 'quiet' }, t('taxi.how')),
  ] : [el('p', {}, t('taxi.none'))]));
}

function drawForm() {
  const names = places.map(p => [p.id, p.stop ? t('taxi.station', { name: pick(p.name) }) : pick(p.name)]);
  const field = (key, options) => {
    const select = el('select', { id: key, onchange: () => {
      const old = form[key], value = ['at', 'people'].includes(key) ? Number(select.value) : select.value;
      form[key] = value;
      if (key === 'from' && form.to === value) form.to = old; // the same place twice: they swap
      if (key === 'to' && form.from === value) form.from = old;
      drawForm();
      drawPrice();
      $(key).focus({ preventScroll: true });
    } }, options.map(([value, text]) => el('option', { value: String(value), selected: value === form[key] }, text)));
    return el('div', { class: `taxi-${key}` }, el('label', { htmlFor: key }, t(`taxi.${key}`)), select);
  };
  $('form').replaceChildren(field('from', names), field('to', names),
    field('at', Array.from({ length: DAY / 30 }, (_, i) => [i * 30, clockText(i * 30)])),
    field('people', Array.from({ length: 12 }, (_, i) => [i + 1, String(i + 1)])));
}

// Every number we have, the ones a visitor needs first. A place's number is its own, from data/places.json and data/eat-hours.json.
function drawNumbers() {
  const row = (name, link) => el('li', {}, el('span', { dir: 'auto' }, name), link);
  const group = (key, rows) => el('section', {}, el('h3', {}, t(`taxi.${key}`)), el('ul', {}, rows));
  const today = dubaiDate(now()), seen = new Set();
  const own = [...data.places.filter(p => p.status !== 'closed' && runsOn(p, today)), ...data.eat].filter(p => p.phone && !seen.has(p.phone) && seen.add(p.phone));
  const bus = data.rides.find(r => r.kind === 'bus' && r.phone);
  $('numbers').replaceChildren(el('h2', {}, t('taxi.numbers')),
    group('emergency', EMERGENCY.map(([what, number]) => row(t(`help.${what}`), call(number, number)))),
    group('around', [row(t('taxi.book'), call(taxiOf(data.rides, 'liwa').phone)), row(t('taxi.abroad'), call(FROM_ABROAD, '+971 2 418 6000')),
      row(t('taxi.support'), call(SUPPORT)), bus && row(t('taxi.bus'), call(bus.phone)), data.railPhone && row(t('taxi.rail'), call(data.railPhone))].filter(Boolean)),
    group('places', own.map(p => row(pick(p.name), call(p.phone)))));
}

function drawFares() {
  const p = taxiOf(data.rides, 'liwa').price, line = (key, vars) => el('li', {}, t(`taxi.fare.${key}`, vars));
  $('fares').replaceChildren(el('summary', {}, t('taxi.fares')), el('ul', {},
    line('start', { day: p.flagfallDay, night: p.flagfallNight.toFixed(2), from: LTR(p.dayTo), to: LTR(p.dayFrom) }), line('km', { n: p.perKm }), line('wait', { n: p.waitingPerMinute.toFixed(2) }),
    line('least', { n: p.minimum }), line('booking', { day: p.bookingFeeDay, night: p.bookingFeeNight })), el('p', { class: 'quiet' }, t('taxi.source')));
}

function drawToll() {
  const toll = data?.fares?.toll;
  if (!toll) { $('toll').replaceChildren(); return; }
  $('toll').replaceChildren(
    el('h3', {}, t('taxi.toll')),
    el('p', {}, t('taxi.tollLede')),
    el('ul', {},
      el('li', {}, t('taxi.tollFee', { n: toll.perCrossing })),
      el('li', {}, t('taxi.tollPeak')),
      el('li', {}, t('taxi.tollFree')),
      el('li', {}, t('taxi.tollFine'))),
    el('p', { class: 'quiet' }, t('taxi.tollSource')));
}

function draw() {
  const html = document.documentElement, other = language() === 'en' ? 'ar' : 'en';
  html.lang = language();
  html.dir = language() === 'ar' ? 'rtl' : 'ltr';
  document.title = `${t('taxi.title')} · ${t('appName')}`;
  drawBack($('brand').parentNode, './');
  $('brand').querySelector('span').textContent = t('appName');
  Object.assign($('lang'), { textContent: other === 'ar' ? 'عربي' : 'EN', lang: other, title: t('otherLanguage') });
  for (const key of ['title', 'lede', 'tip']) $(key).textContent = t(`taxi.${key}`);
  if (data) { drawForm(); drawPrice(); drawNumbers(); drawFares(); drawToll(); }
}

setLanguage(query.get('lang') ?? load('lang') ?? (navigator.language?.startsWith('ar') ? 'ar' : 'en'));
$('lang').addEventListener('click', () => { setLanguage(language() === 'en' ? 'ar' : 'en'); keepLang(language()); draw(); });
buildScene($('view'));
setHour($('view'), 18);
draw();
started();
loadData().then(d => {
  data = d;
  const today = dubaiDate(now());
  places = [...d.stations.filter(s => s.status === 'open').map(s => ({ ...s, stop: true })), ...d.places.filter(p => p.status !== 'closed' && runsOn(p, today))]
    .filter(p => typeof p.lat === 'number' && Object.keys(d.drives.km).some(k => k.split('|').includes(p.id)));
  if (!places.some(p => p.id === form.from)) form.from = 'liwa';
  if (!places.some(p => p.id === form.to) || form.to === form.from) form.to = form.from === 'tal-moreeb' ? 'liwa' : 'tal-moreeb';
  if (!(form.people >= 1 && form.people <= 12)) form.people = 2;
  const asked = Number(query.get('at') ?? NaN);
  form.at = Math.floor((asked >= 0 && asked < DAY ? asked : dubaiMinutes(now(), today)) / 30) * 30 % DAY;
  draw();
  document.body.dataset.ready = 'true';
}, () => { $('status').textContent = t('gaps.failed'); });
