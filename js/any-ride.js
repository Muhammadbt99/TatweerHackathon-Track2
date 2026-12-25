// "We need a ride" from one public place to another, there and back, and the list a driver reads. data/pickups.json has
// the places; visits.py (ask_trip) checks the same shape and answers totals only. It books nothing, and it is for
// licensed taxis: we never put strangers in private cars.
// Each way is one ask with its own secret number, kept on this phone, so it can be sent again or taken back.
// In the demo (?demo=1) nothing is sent, and the counts are made up and say so.
import { el } from './dom.js';
import { DAY, addDays, clockText, dubaiDate, dubaiMinutes } from './time.js';
import { dateText, language, peopleText, phoneShown, pick } from './words.js';
import { isDemo, storage } from './store.js';
import { now } from './clock.js';
import { newId } from './visits.js';
import { carsFor, driveEstimate } from './rides.js';
import { callLink } from './messages.js';
import { RULES } from './rules.js';

export const RIDE_WORDS = {
  en: { title: 'Need a ride?', from: 'From', to: 'To', day: 'Day', at: 'Time', people: 'People', back: 'And back', backAt: 'Back at', today: 'Today',
    ask: 'Tell drivers', busy: 'Sending…', note: 'For licensed taxis. This books nothing.', call: 'Call {number}', price: 'about Dh {low} to {high}',
    sent: 'Drivers can see it', demo: 'Demo: nothing was sent', notSent: 'Not sent: no connection', again: 'Try again', undo: 'Take it back',
    gone: 'We’ll take it back when you’re online', refused: 'We couldn’t add this one. Call a taxi.', another: 'Ask for another',
    way: '{from} to {to}', wanted: 'Other rides wanted', cars: ['1 taxi', '2 taxis', '{n} taxis', '{n} taxis'], example: 'Example: made up' },
  ar: { title: 'تحتاج إلى سيارة؟', from: 'من', to: 'إلى', day: 'اليوم', at: 'الوقت', people: 'الأشخاص', back: 'والعودة أيضًا', backAt: 'وقت العودة', today: 'اليوم',
    ask: 'أخبر السائقين', busy: 'جارٍ الإرسال…', note: 'لسيارات الأجرة المرخّصة. هذا لا يحجز سيارة.', call: 'اتصل بالرقم {number}', price: 'نحو {low} إلى {high} درهمًا',
    sent: 'يراه السائقون', demo: 'عرض تجريبي: لم يُرسل شيء', notSent: 'لم يُرسل: لا يوجد اتصال', again: 'حاول مرة أخرى', undo: 'تراجع عن الطلب',
    gone: 'سنسحبه عندما تتصل بالإنترنت', refused: 'لم نتمكن من إضافة الطلب. اتصل بسيارة أجرة.', another: 'اطلب رحلة أخرى',
    way: 'من {from} إلى {to}', wanted: 'رحلات أخرى مطلوبة', cars: ['سيارة أجرة واحدة', 'سيارتا أجرة', '{n} سيارات أجرة', '{n} سيارة أجرة'], example: 'مثال غير حقيقي' },
};
const word = (key, vars = {}) => RIDE_WORDS[language()][key].replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
const carsText = n => RIDE_WORDS[language()].cars[n === 1 ? 0 : n === 2 ? 1 : n % 100 >= 3 && n % 100 <= 10 ? 2 : 3].replace('{n}', n);
const clock = minutes => `\u2066${clockText(minutes)}\u2069`;

export const STEP = 30, MOST = 12, DAYS = 14; // half hours, people in one ask, days ahead we offer (visits.py takes 31)
const GONE = 30;        // minutes after its time, when a ride leaves the list
const LAST_BACK = 180;  // a way back may be up to 03:00 the next morning: the festival closes at 02:00 on some nights
const KEPT = 8;         // asks one phone keeps

// ---------- what to ask for ----------

const over = ({ date, at }, ms, late = 0) => dubaiMinutes(ms, date) > at + late;

// The days and half hours still to come.
export const rideDays = ms => Array.from({ length: DAYS }, (_, i) => addDays(dubaiDate(ms), i)).filter(date => rideSlots(date, ms).length);
export const rideSlots = (date, ms) => Array.from({ length: DAY / STEP }, (_, i) => i * STEP).filter(at => !over({ date, at }, ms));
// Back later that day, or after midnight (1470 is 00:30 the next day).
export const backTimes = at => Array.from({ length: (DAY + LAST_BACK - at) / STEP }, (_, i) => at + (i + 1) * STEP);

// A form → one ask, or two for there and back: { from, to, at, date, people }, as our server wants them.
export function asksOf({ from, to, date, at, people, back = null }) {
  const there = { from, to, at, date, people };
  return back === null ? [there] : [there, { from: to, to: from, at: back % DAY, date: addDays(date, Math.floor(back / DAY)), people }];
}

// ---------- what this phone keeps ----------

// [{ id, from, to, at, date, people, sent, gone }]. `sent`: the server said yes. `gone`: to be taken back as soon as there
// is a connection. Not under the app's own "liwa." names, because "End my trip" clears those, and without its number an
// ask could never be taken back. It goes by itself when its day is over.
const KEY = 'qadimoon.rides';
let demoKept = [];
const good = a => a !== null && typeof a === 'object' && /^[0-9a-f]{32}$/.test(a.id) && /^\d{4}-\d{2}-\d{2}$/.test(a.date) && !Number.isNaN(Date.parse(a.date))
  && ['from', 'to'].every(k => typeof a[k] === 'string') && ['at', 'people'].every(k => Number.isInteger(a[k]));
function kept() {
  if (isDemo) return demoKept;
  try {
    const list = JSON.parse(storage()?.getItem(KEY) ?? '[]');
    return Array.isArray(list) ? list.filter(good) : [];
  } catch { return []; }
}
function keep(list) {
  if (isDemo) { demoKept = list; return true; }
  try { storage().setItem(KEY, JSON.stringify(list)); return true; } catch { return false; }
}
const change = (id, more) => keep(kept().map(a => (a.id === id ? { ...a, ...more } : a)));
const drop = id => keep(kept().filter(a => a.id !== id));

// The asks to show: today's and later ones, soonest first. Yesterday's are forgotten, as they are on the server.
export function myRides(ms = now()) {
  const list = kept(), today = dubaiDate(ms), still = list.filter(a => a.date >= today);
  if (still.length !== list.length) keep(still);
  return still.sort((a, b) => a.date.localeCompare(b.date) || a.at - b.at);
}

// ---------- to our server ----------

// 'ok', 'refused' (the server said no) or 'offline' (we cannot know whether it arrived)
async function call(method, id, body) {
  if (isDemo) return 'ok';
  try {
    const response = await fetch(`api/rides/${id}`, {
      method, cache: 'no-store', signal: AbortSignal.timeout(6000),
      ...(body && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
    });
    if (response.ok && (await response.json().catch(() => null))?.ok === true) return 'ok';
    return response.status >= 400 && response.status < 500 ? 'refused' : 'offline';
  } catch { return 'offline'; }
}
let last = Promise.resolve(); // one at a time: a slow "take it back" must never land on top of a new try
const inTurn = job => (last = last.then(job, job));

async function sendOne(id) {
  const ask = kept().find(a => a.id === id);
  if (!ask || ask.gone) return 'ok';
  const { from, to, at, date, people } = ask;
  const said = await call('PUT', id, { from, to, at, date, people });
  if (said === 'ok') change(id, { sent: true });
  if (said === 'refused') drop(id); // the server holds nothing with this number
  return said;
}

// Sends one ask, or both ways. The numbers are kept before anything is sent, so trying again never counts a group twice.
// → 'ok', 'refused' or 'offline': the worst of them.
export const askRides = form => inTurn(async () => {
  const asks = asksOf(form).map(ask => ({ id: newId(), ...ask, sent: false }));
  if (kept().length + asks.length > KEPT || !keep([...kept(), ...asks])) return 'refused'; // nowhere to keep the number: then it could not be taken back
  const said = [];
  for (const { id } of asks) said.push(await sendOne(id));
  return ['refused', 'offline'].find(s => said.includes(s)) ?? 'ok';
});
export const tryAgain = id => inTurn(() => sendOne(id));
export const takeRideBack = id => inTurn(async () => {
  change(id, { gone: true });
  const said = await call('DELETE', id);
  if (said !== 'offline') drop(id);
  return said;
});
// Finishes every "take it back" that had no connection. Call it when the page opens and when the phone is online again.
export async function finishRides() {
  for (const { id } of myRides().filter(a => a.gone)) await takeRideBack(id);
}

// ---------- for drivers ----------

// Made-up rides for the demo's day: shown only with ?demo=1, under a label that says so.
export const exampleTrips = date => [
  { date, at: 960, from: 'liwa-station', to: 'tal-moreeb', people: 9, cars: 3, groups: 3 },
  { date, at: 1020, from: 'liwa-station', to: 'mezairaa-bus', people: 4, cars: 1, groups: 1 },
  { date, at: 1320, from: 'liwa-village', to: 'liwa-station', people: 14, cars: 5, groups: 5 },
];
// The demo's totals with this phone's own asks counted in, as our server would count them.
export function withMine(trips, asks) {
  const out = trips.map(r => ({ ...r }));
  for (const { from, to, at, date, people } of asks) {
    const cars = carsFor(people, RULES.taxiSeats), row = out.find(r => r.date === date && r.at === at && r.from === from && r.to === to);
    if (row) Object.assign(row, { people: row.people + people, cars: row.cars + cars, groups: row.groups + 1 });
    else out.push({ date, at, from, to, people, cars, groups: 1 });
  }
  return out;
}

// The rows a driver can still use, soonest first.
export const tripRows = (trips, ms) => (trips ?? []).filter(r => !over(r, ms, GONE))
  .sort((a, b) => a.date.localeCompare(b.date) || a.at - b.at || a.from.localeCompare(b.from) || a.to.localeCompare(b.to));

const wayText = (places, { from, to }) => {
  const name = id => pick(places.find(p => p.id === id)?.name ?? id);
  return word('way', { from: name(from), to: name(to) });
};

// The driver's list, from the `trips` of GET api/rides. `day` is the date the page already shows, so it isn't said twice. null when there is nothing: an empty list takes no space.
export function rideList(trips, places, { ms = now(), example = isDemo, day = null } = {}) {
  const rows = tripRows(trips, ms), dates = [...new Set(rows.map(r => r.date))];
  if (!rows.length) return null;
  return el('section', { class: 'any-list', 'aria-labelledby': 'any-list-title' },
    el('h2', { id: 'any-list-title' }, word('wanted')), example && el('p', { class: 'demo-tag' }, word('example')),
    dates.map(date => [(dates.length > 1 || date !== day) && el('h3', {}, dateText(date)), el('ol', {}, rows.filter(r => r.date === date).map(r => el('li', {},
      el('strong', {}, clock(r.at)), el('span', {}, wayText(places, r)), el('b', {}, `${peopleText(r.people)} · ${carsText(r.cars)}`))))]).flat().filter(Boolean));
}

// ---------- for visitors ----------

// The card: the asks this phone has out, and the form. It draws itself again after every tap.
//   places: pickups.json's. from, to, date, at, people: what the form starts with.
//   rides, km: rides.json's `rides` and drive-times.json's `km`, for the taxi's number and the guide price.
//   onchange: called after an ask is sent or taken back.
export function anyRide({ places, rides = [], km = null, from = 'liwa-station', to = 'tal-moreeb', date = null, at = null, people = 2, onchange = () => {} }) {
  const form = { from, to, date, at, people, back: null };
  const box = el('section', { class: 'any-ride', 'aria-labelledby': 'any-ride-title' });
  const said = el('p', { class: 'any-said', role: 'status' }); // stays in the page, so a screen reader hears it change
  const taxi = rides.find(r => r.kind === 'taxi' && r.phone);
  let asking = !myRides().length, busy = false;

  // Only times still to come; a page left open moves on by itself. false: what was chosen had to change.
  function tidy() {
    const before = `${form.date} ${form.at} ${form.back}`, days = rideDays(now());
    if (!days.includes(form.date)) { form.date = days[0]; }
    const slots = rideSlots(form.date, now());
    if (!slots.includes(form.at)) form.at = slots.find(m => m >= form.at) ?? slots[0];
    if (form.back !== null && !backTimes(form.at).includes(form.back)) form.back = backTimes(form.at).find(m => m >= form.at + 180) ?? backTimes(form.at).at(-1);
    return before === `${form.date} ${form.at} ${form.back}`;
  }
  const choose = (key, name, options, number = true) => {
    const select = el('select', { 'data-key': key, onchange: () => {
      const value = number ? Number(select.value) : select.value, old = form[key];
      form[key] = value;
      if (key === 'from' && form.to === value) form.to = old; // the same place twice: they swap
      if (key === 'to' && form.from === value) form.from = old;
      said.textContent = '';
      draw(key);
    } }, options.map(([value, text]) => el('option', { value: String(value), selected: value === form[key] }, text)));
    return el('label', { class: `any-${key}` }, el('span', {}, word(name)), select);
  };
  const price = ask => {
    const drive = id => places.find(p => p.id === id)?.drive;
    const one = km && drive(ask.from) && drive(ask.to) ? driveEstimate({ station: 'liwa' }, rides, km, drive(ask.from), drive(ask.to), ask.at) : null;
    const cars = carsFor(ask.people, RULES.taxiSeats);
    return one && word('price', { low: one.low * cars, high: one.high * cars });
  };
  // `job` answers 'ok', 'refused' or 'offline'. What went wrong with one ask stands beside it; only a refusal needs its own line.
  async function run(job, focus) {
    if (busy) return;
    busy = true;
    said.textContent = '';
    draw();
    const answer = await job();
    busy = false;
    if (answer === 'refused') { said.textContent = word('refused'); asking = asking || !myRides().length; }
    draw(focus);
    onchange();
  }
  const row = ask => {
    const state = ask.gone ? 'gone' : !ask.sent ? 'notSent' : isDemo ? 'demo' : 'sent', cost = price(ask);
    return el('li', { class: ask.sent && !ask.gone ? 'sent' : null },
      el('strong', {}, `${dateText(ask.date, language(), false)} · ${clock(ask.at)}`), el('span', {}, wayText(places, ask)),
      el('span', {}, [peopleText(ask.people), cost].filter(Boolean).join(' · ')), el('b', {}, word(state)),
      !ask.gone && el('div', {}, !ask.sent && el('button', { type: 'button', class: 'link', disabled: busy, onclick: () => run(() => tryAgain(ask.id), 'mine') }, word('again')),
        el('button', { type: 'button', class: 'link', disabled: busy, onclick: () => run(async () => {
          const answer = await takeRideBack(ask.id);
          asking = asking || !myRides().length;
          return answer === 'refused' ? 'ok' : answer; // gone from the server either way
        }, 'mine') }, word('undo'))));
  };
  function draw(focus = null) {
    tidy();
    const mine = myRides(), names = places.map(p => [p.id, pick(p.name)]), today = dubaiDate(now());
    box.replaceChildren(...[
      el('h2', { id: 'any-ride-title', tabIndex: -1 }, word('title')),
      mine.length > 0 && el('ul', { class: 'any-mine' }, mine.map(row)),
      asking && el('form', { onsubmit: event => {
        event.preventDefault();
        if (!tidy()) { draw('at'); return; } // left open too long: show the new time first
        run(async () => { const answer = await askRides(form); if (answer !== 'refused') asking = false; return answer; }, 'mine');
      } },
        choose('from', 'from', names, false), choose('to', 'to', names, false),
        choose('date', 'day', rideDays(now()).map(d => [d, d === today ? word('today') : dateText(d)]), false),
        choose('at', 'at', rideSlots(form.date, now()).map(m => [m, clockText(m)])),
        choose('people', 'people', Array.from({ length: MOST }, (_, i) => [i + 1, String(i + 1)])),
        el('label', { class: 'any-return' }, el('input', { type: 'checkbox', checked: form.back !== null, 'data-key': 'return',
          onchange: event => { form.back = event.currentTarget.checked ? -1 : null; draw('return'); } }), el('span', {}, word('back'))),
        form.back !== null && choose('back', 'backAt', backTimes(form.at).map(m => [m, m < DAY ? clockText(m) : `${clockText(m)} · ${dateText(addDays(form.date, 1), language(), false)}`])),
        el('button', { class: 'big', type: 'submit', disabled: busy }, word(busy ? 'busy' : 'ask'))),
      !asking && mine.length < KEPT - 1 && el('button', { type: 'button', class: 'link', onclick: () => { asking = true; draw('from'); } }, word('another')),
      said,
      el('p', { class: 'any-note' }, word('note'), taxi && ' ', taxi && el('a', { href: callLink(taxi.phone) }, word('call', { number: `\u2066${phoneShown(taxi.phone)}\u2069` }))),
    ].filter(Boolean));
    if (focus) (box.querySelector(focus === 'mine' ? '.any-mine button' : `[data-key="${focus}"]`) ?? box.querySelector('h2')).focus({ preventScroll: true });
  }
  draw();
  const finish = () => { if (!busy && myRides().some(a => a.gone)) finishRides().then(() => { asking = asking || !myRides().length; draw(); onchange(); }); };
  globalThis.addEventListener?.('online', finish);
  finish();
  return box;
}
