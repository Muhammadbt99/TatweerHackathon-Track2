// Host anything (together.html): the rules, the example, and the way to our server. No page here, so the tests can use it.
// gatherings.py checks the same things again.
import { RULES } from './rules.js';
import { DAY, addDays, dubaiDate, dubaiMinutes } from './time.js';
import { dubaiMoment, escapeText, fold } from './ics.js';

export const KINDS = ['learn', 'help', 'food', 'farm', 'faith', 'sport', 'culture', 'family', 'stay', 'other'];
export const NEEDS = ['lift', 'steps', 'pram', 'arabic', 'english', 'veg'];
export const STATUSES = ['on', 'full', 'moved', 'off'];
export const MOST = { title: 60, place: 80, note: 160, want: 40, wants: 8, party: 60, seats: 5000, days: 120 };
const LINK = /https?:|www\.|\.(com|net|org|ae|io|me|co)\b/i;

const isWhole = (n, low, high) => Number.isInteger(n) && n >= low && n <= high;
const fits = (text, most, needed) => typeof text === 'string' && text.trim().length <= most && (!needed || text.trim() !== '');

// What is wrong with a new gathering: the name of the first field, or null.
export function wrongField(g, today) {
  for (const [field, needed] of [['title', true], ['place', true], ['note', false]]) {
    if (!fits(g[field], MOST[field], needed)) return field;
    if (LINK.test(g[field])) return 'link';
  }
  if (!KINDS.includes(g.kind)) return 'kind';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(g.date) || g.date < today || g.date > addDays(today, MOST.days)) return 'date';
  if (!isWhole(g.begin, 0, DAY - 1)) return 'begin';
  if (!isWhole(g.seats, 0, MOST.seats)) return 'seats';
  if (g.wants.length > MOST.wants) return 'wants';
  for (const w of g.wants) { if (!fits(w.what, MOST.want, true) || !isWhole(w.many, 1, 500)) return 'wants'; if (LINK.test(w.what)) return 'link'; }
  return null;
}

// The host's list, one thing on each line: "20 chairs", "chairs 20" or "chairs" → [{ what, many }]
export function readWants(text) {
  const western = text.replace(/[٠-٩]/g, d => d.charCodeAt(0) - 0x660);
  return western.split('\n').map(line => line.trim()).filter(Boolean).map(line => {
    const found = /^(\d{1,3})\s*[x×]?\s+(.+)$/.exec(line) ?? /^(.+?)\s*[x×:]?\s+(\d{1,3})$/.exec(line);
    if (!found) return { what: line, many: 1 };
    const [many, what] = /^\d+$/.test(found[1]) ? [found[1], found[2]] : [found[2], found[1]];
    return { what: what.trim(), many: Number(many) };
  });
}

// Every arrival once, first train first, and people coming by road last: [{ train, people, came, groups }]
export function byArrival(groups) {
  const all = new Map();
  for (const g of groups) {
    const row = all.get(g.train) ?? { train: g.train, people: 0, came: 0, groups: [] };
    row.people += g.people;
    if (g.came) row.came += g.people;
    row.groups.push(g);
    all.set(g.train, row);
  }
  return [...all.values()].sort((a, b) => (a.train ?? Infinity) - (b.train ?? Infinity));
}

// "#g=<id>" for guests, "#g=<id>&key=<key>" for the host
export function readHash(hash) {
  const at = new URLSearchParams(hash.replace(/^#/, '')), id = at.get('g'), key = at.get('key');
  return /^[0-9a-f]{16}$/.test(id ?? '') ? { id, key: /^[0-9a-f]{32}$/.test(key ?? '') ? key : null } : null;
}

export const newGuest = () => [...crypto.getRandomValues(new Uint8Array(16))].map(n => n.toString(16).padStart(2, '0')).join('');

// A calendar event with an alarm two hours before.
export function calendarOf(g, link, lang, made = Date.now()) {
  const stamp = ms => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, ''), at = dubaiMoment(g.date, g.begin);
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//Qadimoon//${lang.toUpperCase()}`, 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
    `UID:${g.id}@qadimoon`, `DTSTAMP:${stamp(made)}`, `DTSTART:${stamp(at)}`, `DTEND:${stamp(at + 2 * 3600000)}`,
    `SUMMARY:${escapeText(g.title)}`, `LOCATION:${escapeText(g.place)}`, `DESCRIPTION:${escapeText([g.note, link].filter(Boolean).join('\n'))}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:-PT2H', `DESCRIPTION:${escapeText(g.title)}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}

// ---------- the way to our server ----------

const problem = why => Object.assign(new Error(why), { why });
const WHY = { 400: 'refused', 403: 'key', 404: 'gone', 409: 'full', 429: 'busy' };

async function ask(method, path, { key, body } = {}) {
  let response;
  try {
    response = await fetch(`api/gatherings${path}`, { method, cache: 'no-store', signal: AbortSignal.timeout(8000),
      headers: { ...(body && { 'Content-Type': 'application/json' }), ...(key && { 'X-Board-Key': key }) }, body: body && JSON.stringify(body) });
  } catch { throw problem('offline'); }
  if (!response.ok) throw problem(WHY[response.status] ?? 'offline');
  const answer = await response.json().catch(() => null);
  if (answer?.ok !== true) throw problem('offline');
  return answer;
}

export const server = {
  list: async () => (await ask('GET', '')).gatherings,
  make: body => ask('POST', '', { body }),
  look: async id => (await ask('GET', `/${id}`)).gathering,
  screen: async (id, key) => (await ask('GET', `/${id}/screen`, { key })).gathering,
  come: (id, guest, body) => ask('PUT', `/${id}/guests/${guest}`, { body }),
  leave: (id, guest) => ask('DELETE', `/${id}/guests/${guest}`),
  say: (id, key, status, say) => ask('PUT', `/${id}/say`, { key, body: { status, say } }),
  came: (id, key, n, came) => ask('POST', `/${id}/came`, { key, body: { n, came } }),
  remove: (id, key) => ask('DELETE', `/${id}`, { key }),
};

// The example (?demo=1): the same answers from made-up people, kept in this page only. Nothing is sent.
export const EXAMPLE = { id: 'e'.repeat(16), key: 'e'.repeat(32) };
const FINAL = '2026-12-26'; // the same Saturday as the live example of the cafe, until it has passed
// `date`: the day it is on (exampleDay)
export const exampleDay = now => { const today = dubaiDate(now); const next = dubaiMinutes(now, today) < 960 ? today : addDays(today, 1); return next > FINAL ? next : FINAL; }; // late in the day, tomorrow
export function example(words, trains, now = Date.now()) {
  const all = new Map();
  let n = 0;
  const later = trains.filter(m => m < 1080), first = later.at(-2) ?? later.at(-1) ?? null, second = later.at(-1) ?? null;
  const add = (id, key, g, guests = []) => all.set(id, { ...g, id, key, status: 'on', say: '', listed: false, guests: new Map(guests.map((x, i) => [`${i}`.padStart(32, '0'), { n: ++n, came: false, needs: [], brings: g.wants.map(() => 0), ...x }])) });
  add(EXAMPLE.id, EXAMPLE.key, { ...words, date: exampleDay(now), begin: 1050, station: 'liwa', seats: 80, open: true },
    [{ people: 28, train: first, brings: [0, 0] }, { people: 4, train: second, needs: ['lift'], brings: [0, 2] }, { people: 2, train: second, needs: ['steps'], brings: [0, 0] }, { people: 6, train: null, brings: [12, 4] }]);
  const get = id => all.get(id) ?? (() => { throw problem('gone'); })();
  const show = g => {
    const guests = [...g.guests.values()];
    const { key: _, guests: __, listed: ___, ...rest } = g;
    return { ...rest, coming: guests.reduce((sum, x) => sum + x.people, 0), brought: g.wants.map((_w, i) => guests.reduce((sum, x) => sum + (x.brings[i] ?? 0), 0)) };
  };
  return {
    list: async () => [show(get(EXAMPLE.id))], // as on the real page: one you make waits for our approval
    make: async body => { const id = newGuest().slice(16), key = newGuest(); add(id, key, body); return { id, key }; },
    look: async id => show(get(id)),
    screen: async id => {
      const g = get(id), needs = {}, lifts = new Map();
      for (const x of g.guests.values()) for (const need of x.needs) needs[need] = (needs[need] ?? 0) + 1;
      for (const x of g.guests.values()) if (x.needs.includes('lift')) lifts.set(x.train, (lifts.get(x.train) ?? 0) + x.people);
      return { ...show(g), listed: id === EXAMPLE.id, needs, lifts: [...lifts].sort((a, b) => (a[0] ?? Infinity) - (b[0] ?? Infinity)).map(([train, people]) => ({ train, people })), groups: [...g.guests.values()].map(({ n, people, train, came }) => ({ n, people, train, came })) };
    },
    come: async (id, guest, body) => {
      const g = get(id), others = [...g.guests].filter(([key]) => key !== guest).reduce((sum, [, x]) => sum + x.people, 0);
      if (g.status === 'off' || (g.status === 'full' && !g.guests.has(guest)) || (g.seats && others + body.people > g.seats)) throw problem('full');
      g.guests.set(guest, { n: g.guests.get(guest)?.n ?? ++n, came: false, ...body });
    },
    leave: async (id, guest) => { get(id).guests.delete(guest); },
    say: async (id, _key, status, say) => { Object.assign(get(id), { status, say }); },
    came: async (id, _key, which, came) => { for (const x of get(id).guests.values()) if (x.n === which) x.came = came; },
    remove: async id => { all.delete(id); },
  };
}

// How guests by train get home from something that starts at `begin`. table: timetable() for that day.
// { known: false }: no trains are listed for the day. { last: null }: none that a guest could still catch after it starts.
// Else the last train home, and when to be at the station for it.
export function homeAfter(table, begin) {
  if (!table.arrive.length && !table.home.length) return { known: false };
  const last = table.home.filter(m => m - RULES.backBefore > begin).at(-1) ?? null;
  return { known: true, last, be: last === null ? null : last - RULES.backBefore };
}

// Trains worth offering a guest: the ones that get in that day before it begins, or, if none do, all of them.
export function trainsFor(arrivals, begin) {
  const before = arrivals.filter(m => m % DAY <= begin);
  return (before.length ? before : arrivals).map(m => m % DAY);
}

export const isOver = (g, now) => dubaiMinutes(now, g.date) > g.begin + 6 * 60;
