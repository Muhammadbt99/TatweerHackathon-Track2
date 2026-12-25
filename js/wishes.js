// "I couldn't find…": a visitor taps what they looked for near a station and did not find, or types it
// (js/say-wish.js). A tap sends the station and one thing from this short list, nothing else: no name, no
// time (the server adds the day and hour from its own clock). Owners and young sellers see the counts on the page for
// businesses, so they know what is missing and when. visits.py WISHES has the same list.
// In the demo (?demo=1) nothing is sent, and the counts are made up and say so.
import { el, icon } from './dom.js';
import { t, pick, language } from './words.js';
import { isDemo } from './store.js';
import { clockText } from './time.js';
import { sayWish } from './say-wish.js';
import { answerButtons, answerOnYourPage, demoSaid, nowAt, strength, tapsNote } from './wish-answers.js';

export const WISHES = ['coffee', 'meal', 'sweets', 'dates', 'drinks', 'gifts', 'toilet', 'shade', 'charging', 'taxi', 'meat'];

// What kind of thing each one is, to sort the owners' list. A typed thing brings its own `kind` (visits.py WISH_GROUPS).
export const GROUPS = ['food', 'buy', 'service'];
const GROUP_OF = { coffee: 'food', meal: 'food', sweets: 'food', drinks: 'food', dates: 'buy', gifts: 'buy', meat: 'buy', toilet: 'service', shade: 'service', charging: 'service', taxi: 'service' };
export const groupOf = w => w.kind ?? GROUP_OF[w.what];
// its name: the button's own words, or what a visitor typed, as the AI named it in both languages
export const wishName = w => (w.name ? pick(w.name) : t(`wish.what.${w.what}`));

// made-up counts for the demo: shown only with ?demo=1, under a label that says they are made up
export const EXAMPLE_WISHES = [
  { station: 'liwa', what: 'coffee', n: 14, days: 6, answers: 1, hours: { 10: 3, 11: 5, 12: 4, 13: 2 } },
  { station: 'liwa', what: 'shade', n: 9, days: 5, answers: 0, hours: { 12: 4, 13: 3, 14: 2 } },
  { station: 'liwa', what: 'meal', n: 7, days: 3, answers: 2, hours: { 12: 3, 13: 4 } },
  { station: 'liwa', what: 'example-power-bank', name: { en: 'Power bank', ar: 'بطارية متنقلة' }, kind: 'buy', n: 5, days: 3, answers: 0, hours: { 17: 3, 18: 2 } },
  { station: 'liwa', what: 'charging', n: 4, days: 2, answers: 0, hours: { 16: 2, 17: 2 } },
];

// one made-up business from js/example-food.js says it has one of them
const EXAMPLE_HAVE = [{ station: 'liwa', what: 'coffee', id: 'example-stall', name: { en: 'Sadu Corner', ar: 'ركن السدو' } }];

export async function sendWish(station, what) {
  if (isDemo) return true; // the demo talks to no server
  try {
    const response = await fetch('api/wishes', {
      method: 'POST', cache: 'no-store', signal: AbortSignal.timeout(6000),
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ station, what }),
    });
    return response.ok && (await response.json().catch(() => null))?.ok === true;
  } catch { return false; }
}

export async function getWishes() {
  if (isDemo) return { wishes: EXAMPLE_WISHES, have: EXAMPLE_HAVE, days: 14, example: true };
  const response = await fetch('api/wishes', { cache: 'no-store', signal: AbortSignal.timeout(6000) });
  const answer = await response.json();
  if (!answer.ok) throw new Error('no wishes');
  return answer;
}

// The busiest hours of one wish, as "11:00–13:00" (the hours with at least half of its busiest hour).
export function wishHours(hours) {
  const list = Object.entries(hours ?? {}).map(([h, n]) => [Number(h), n]).sort((a, b) => a[0] - b[0]);
  if (!list.length) return null;
  const top = Math.max(...list.map(([, n]) => n));
  const busy = list.filter(([, n]) => n >= top / 2).map(([h]) => h);
  return `${clockText(busy[0] * 60)}–${clockText(((busy.at(-1) + 1) % 24) * 60)}`;
}

// Arabic reads the other way, so there it says from … to …
export const hoursText = (hours, code = language()) => (code === 'ar' ? hours.replace(/^(.+)–(.+)$/, 'من $1 إلى $2') : hours);

// "3 times"; in Arabic مرة واحدة، مرتان، 3 مرات، 11 مرة (the number decides the form)
export function timesText(n, code = language()) {
  if (code !== 'ar') return t(n === 1 ? 'wish.timesOne' : 'wish.times', { n }, code);
  return t(n === 1 ? 'wish.timesOne' : n === 2 ? 'wish.timesTwo' : n <= 10 ? 'wish.timesFew' : 'wish.times', { n }, code);
}

// For visitors: folded to one line, then the buttons. Each one sends once; it then says thanks, and gives what
// we do know: `help(what)` is a place or a number to call now, or null. `open`: keep it open when drawn again.
// `have`: businesses that say they have something visitors looked for here (js/wish-answers.js), shown above the buttons.
export function wishCard(station, { send = sendWish, sent = new Set(), help = () => null, open = false, have = [], example = false } = {}) {
  const now = el('div', { class: 'wish-help' });
  const said = el('p', { class: 'wish-said', role: 'status' });
  const mark = whats => { // the same button can stand twice: below, and beside what was typed
    for (const what of whats) {
      sent.add(`${station}|${what}`);
      for (const b of card.querySelectorAll(`[data-wish="${what}"]`)) b.setAttribute('aria-pressed', 'true');
    }
  };
  const choice = what => el('button', { type: 'button', class: 'chip wish-chip', 'data-wish': what, 'aria-pressed': String(sent.has(`${station}|${what}`)), onclick: async e => {
    const b = e.currentTarget;
    if (sent.has(`${station}|${what}`)) { now.replaceChildren(...[help(what)].filter(Boolean)); return; }
    b.disabled = true;
    const ok = await send(station, what);
    b.disabled = false;
    if (ok) mark([what]);
    said.textContent = t(ok ? 'wish.thanks' : 'wish.notSent');
    now.replaceChildren(...[help(what)].filter(Boolean)); // also with no connection
    (now.firstChild ?? said).scrollIntoView({ block: 'nearest' });
  } }, t(`wish.what.${what}`));
  const card = el('details', { class: 'wish', open },
    el('summary', { id: 'wish-title' }, icon('bell'), el('span', {}, t('wish.title'))),
    nowAt(have.map(h => ({ ...h, name: h.name?.en ? pick(h.name) : h.name })), { example }),
    el('p', { class: 'wish-lede' }, t('wish.lede')),
    sayWish(station, { choice, help, sorted: mark }),
    el('p', { class: 'wish-or' }, t('wish.or')),
    el('div', { class: 'wish-choices', role: 'group', 'aria-labelledby': 'wish-title' }, WISHES.map(choice)),
    said, now,
    el('p', { class: 'wish-private' }, t('wish.private')));
  return card;
}

let triedOne = false; // the example's buttons were tried: said again when the page is drawn again
let group = 'all'; // which kind an owner is looking at: kept when the page is drawn again

// All, Food and drink, To buy, Services: only the kinds that are there, and nothing when there is just one.
function groupChips(list, draw) {
  const there = GROUPS.filter(g => list.some(w => groupOf(w) === g));
  if (there.length < 2) return null;
  const chips = ['all', ...there].map(g => el('button', { type: 'button', class: 'chip', 'data-group': g, 'aria-pressed': String(group === g), onclick: () => {
    group = g;
    for (const c of chips) c.setAttribute('aria-pressed', String(c.dataset.group === g));
    draw();
  } }, t(`wish.group.${g}`)));
  return el('div', { class: 'wish-groups', role: 'group', 'aria-label': t('wish.groups') }, chips);
}

// For businesses: what visitors could not find, most asked first, with when, on how many days and how many answered.
// `owner`: this phone has a listing, so it gets the way to answer. The example's buttons work, and send nothing.
export function wishBoard(answer, stations, { owner = false } = {}) {
  const tried = el('p', { class: 'wish-said', role: 'status' }, triedOne ? demoSaid() : '');
  const name = id => pick(stations.find(s => s.id === id)?.name ?? { en: id, ar: id });
  const list = answer?.wishes ?? [];
  const rows = el('ol', { class: 'wish-list' });
  // most asked first, as the server sorted them; a kind shows only its own
  const draw = () => rows.replaceChildren(...list.filter(w => group === 'all' || groupOf(w) === group).slice(0, 10).map(w => el('li', {},
    el('strong', {}, wishName(w)),
    el('span', {}, [name(w.station), wishHours(w.hours) && t('wish.mostly', { hours: hoursText(wishHours(w.hours)) })].filter(Boolean).join(' · ')),
    el('b', { class: 'wish-n' }, timesText(w.n)),
    strength(w) && el('span', { class: 'wish-strength' }, strength(w)),
    answer.example && answerButtons(w, null, () => { triedOne = true; for (const p of document.querySelectorAll('.biz-wishes .wish-said')) p.textContent = demoSaid(); return true; }))));
  if (!list.some(w => groupOf(w) === group)) group = 'all';
  draw();
  return el('section', { class: 'biz-wishes', 'aria-labelledby': 'wishes-title' },
    el('h2', { id: 'wishes-title' }, t('wish.boardTitle', { days: answer?.days ?? 14 })),
    answer?.example && el('p', { class: 'demo-tag' }, t('wish.example')),
    el('p', { class: 'quiet' }, t('wish.boardWhy')),
    answer === null ? el('p', { class: 'quiet' }, t('wish.offline'))
      : list.length === 0 ? el('p', { class: 'wish-none' }, t('wish.none'))
        : [groupChips(list, draw), rows],
    answer?.example && tried,
    list.length > 0 && tapsNote(),
    owner && list.length > 0 && answerOnYourPage());
}
