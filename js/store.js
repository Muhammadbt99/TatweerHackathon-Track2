// Remembers your trip on this phone only. In the demo nothing is written,
// so showing the app to someone can never touch your real plan.
export const isDemo = new URLSearchParams(globalThis.location?.search).get('demo') === '1';

const memory = new Map();

// Phones from before 2022 have no AbortSignal.timeout. Without it every question to our server would fail as "offline".
if (globalThis.AbortSignal && !AbortSignal.timeout) {
  AbortSignal.timeout = ms => { const stop = new AbortController(); setTimeout(() => stop.abort(), ms); return stop.signal; };
}

// What each saved value must look like. Storage can hold anything (an old version, a broken
// browser, someone poking at it), so a value of the wrong shape is dropped here, at the door,
// and the app starts fresh instead of showing a blank page.
const isObject = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const isText = v => typeof v === 'string';
const isNumber = v => typeof v === 'number' && Number.isFinite(v);
const isStop = s => isObject(s) && isText(s.id) && [s.arrive, s.begin, s.leave].every(isNumber);
const isDate = v => isText(v) && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
const isLang = v => v === 'en' || v === 'ar';

export const SHAPES = {
  // the trip form: keep each field only if it has the right type (missing fields come from the defaults)
  form: v => (isObject(v) ? Object.fromEntries(Object.entries(v).filter(([k, x]) =>
    (['people', 'backBefore', 'busBefore'].includes(k) ? isNumber(x) : k === 'date' ? isDate(x) : isText(x)))) : null),
  order: v => (Array.isArray(v) && v.every(isText) ? v : null),
  planFor: v => (isText(v) ? v : null),
  screen: v => (isText(v) ? v : null),
  // the started day, read every second on "Now"
  day: v => (isObject(v) && isObject(v.trip) && isDate(v.trip.date) && isNumber(v.trip.arrive) && isNumber(v.trip.depart)
    && Array.isArray(v.stops) && v.stops.every(isStop) && [v.leaveBy, v.leaveStation, v.left].every(isNumber)
    && (v.skipped === undefined || Array.isArray(v.skipped)) ? v : null),
  // the cafes you told: { place: { id, visit, came } }. A broken entry is dropped, the rest kept.
  goal: v => (isObject(v) && isText(v.id) ? { id: v.id, key: isText(v.key) ? v.key : null } : null), // the place whose link you opened (js/goal.js)
  sent: v => (isObject(v) ? Object.fromEntries(Object.entries(v).filter(([, s]) =>
    isObject(s) && [s.visit, s.maybe].every(x => x == null || (isObject(x) && isText(x.date))))) : null),
  listing: v => (isObject(v) && /^[0-9a-f]{16}$/.test(v.id) && isText(v.key) ? { id: v.id, key: v.key } : null), // this phone's business listing and its edit key
  // past trips, kept on this phone only (js/trips.js)
  trips: v => (Array.isArray(v) ? v.filter(x => isObject(x) && isText(x.station) && isDate(x.date) && isNumber(x.arrive) && isNumber(x.depart)
    && Array.isArray(x.order) && x.order.every(isText)).slice(0, 12) : null),
  // the Liwa passport (js/passport.js): { page: the day it was stamped }. A broken stamp is dropped, the rest kept.
  passport: v => (isObject(v) ? Object.fromEntries(Object.entries(v).filter(([, d]) => isDate(d))) : null),
  answered: v => (isText(v) ? v : null), // the trip date we last said "Did this plan help?" for
  reported: v => (Array.isArray(v) && v.every(isText) ? v : null), // the businesses this phone reported: one report each
  viewed: v => (isObject(v) && isText(v.date) && Array.isArray(v.seen) && v.seen.every(isText) ? v : null), // counted once a day
  // gatherings (js/together.js): the ones this phone hosts, with their keys, and the answers it sent
  hosted: v => (Array.isArray(v) ? v.filter(x => isObject(x) && /^[0-9a-f]{16}$/.test(x.id) && /^[0-9a-f]{32}$/.test(x.key) && isText(x.title) && isDate(x.date)).slice(0, 30) : null),
  going: v => (Array.isArray(v) ? v.filter(x => isObject(x) && /^[0-9a-f]{16}$/.test(x.id) && /^[0-9a-f]{32}$/.test(x.guest) && isText(x.title) && isDate(x.date) && isObject(x.answer)).slice(0, 30) : null),
  backBy: v => (isObject(v) && isText(v.place) && Number.isInteger(v.back) && [0, 1, 2].includes(v.rang) ? { place: v.place, back: v.back, rang: v.rang } : null), // "I'll be back by" (js/watch-link.js)
  saved: v => (Array.isArray(v) ? v.filter(p => isObject(p) && isText(p.id) && (isText(p.name) || (isObject(p.name) && isText(p.name.en)))).slice(0, 60) : null), // saved places (js/saved.js)
  sunset: v => (isObject(v) && isText(v.key) && isDate(v.date) && [30, 45, 60].includes(v.minutes) && [v.was, v.made].every(x => Array.isArray(x) && x.every(isText)) ? v : null), // staying for the sunset (js/sunset-day.js)
  // what they ordered on food.html, for "Come back" (js/come-back.js): { id, name, item, whatsapp, date }
  orders: v => (Array.isArray(v) ? v.filter(o => isObject(o) && isText(o.id) && o.name && o.item && isDate(o.date) && (o.whatsapp == null || isText(o.whatsapp))).slice(0, 30) : null),
  carLater: v => (isObject(v) ? { send: isObject(v.send) ? v.send : null, undo: isText(v.undo) ? v.undo : null } : null), // a tap on car.html that waits for a signal (js/not-sent.js)
  boards: v => (Array.isArray(v) && v.every(isText) ? v : null), // the places that could be told "I'm coming" when we last had a signal
  lang: v => (isLang(v) ? v : null),
  board: v => (isObject(v) && isText(v.place) && isText(v.key) ? { place: v.place, key: v.key } : null), // a cafe's own screen: its board's link
  notCounted: v => (Array.isArray(v) && v.every(isText) ? v.slice(-300) : null), // groups the cafe took off its own board (js/board.js)
  boardLang: v => (isLang(v) ? v : null),
  joinLang: v => (isLang(v) ? v : null),
};

export function load(key) {
  try {
    const text = isDemo ? memory.get(key) : localStorage.getItem(`liwa.${key}`);
    const value = text ? JSON.parse(text) : null;
    return value === null || !SHAPES[key] ? value : SHAPES[key](value);
  } catch { return null; } // blocked or damaged storage: start fresh
}

export function save(key, value) {
  const text = JSON.stringify(value);
  if (isDemo) { memory.set(key, text); return; }
  try { localStorage.setItem(`liwa.${key}`, text); } catch { /* private mode: the app still works */ }
}

// "End my trip": everything this app keeps in this browser goes, except the language you chose, a cafe's board, a business's edit key and the list of past trips.
const KEEP = ['lang', 'board', 'notCounted', 'boardLang', 'joinLang', 'listing', 'trips', 'hosted', 'going', 'passport', 'car', 'carLater', 'backBy', 'saved']; // a business's edit key and past trips are not part of this trip; a car visit can still be cancelled (js/car.js clears it the next day)
export function forget() {
  if (isDemo) { for (const key of [...memory.keys()]) if (!KEEP.includes(key)) memory.delete(key); return; }
  try {
    for (const key of Object.keys(localStorage)) if (key.startsWith('liwa.') && !KEEP.includes(key.slice(5))) localStorage.removeItem(key);
  } catch { /* storage blocked: nothing was kept */ }
}

// The browser's storage, or null where it is blocked: even asking for it can throw.
export function storage() {
  try { return globalThis.localStorage ?? null; } catch { return null; }
}

// The page is drawn: hide the "Something didn't load" note in the HTML, and allow one more
// automatic reload if a file fails later in this tab. (The note's script reloads only once.)
export function started() {
  document.documentElement.dataset.started = '1';
  try { sessionStorage.removeItem('triedAgain'); } catch { /* blocked storage: nothing to clear */ }
}

// The language you chose, also put in the address if it names one: Back and reload then keep your choice.
export function keepLang(lang) {
  save('lang', lang);
  const url = new URL(location.href);
  if (!url.searchParams.has('lang')) return;
  url.searchParams.set('lang', lang);
  history.replaceState(history.state, '', url);
}
