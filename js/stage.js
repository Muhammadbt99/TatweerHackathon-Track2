// One screen for the judges: a visitor's phone on the left, the cafe's board on the right.
// Both are the real pages in demo mode, talking to each other inside this browser.
// "Fill the train" shows a QR code to join.html for this stage's room. With our server there, phones that scan it
// send their tap through it (api/rooms: in memory only, never counted) and it lands on this board (js/hall.js).
// With no server the code is for show, and "Try it on the phone" puts join.html in the handset instead.
import { el, icon } from './dom.js';
import { drawBack } from './back.js';
import { t, pick, peopleText, setLanguage, language } from './words.js';
import { clockText, dubaiMinutes } from './time.js';
import { trainArrived } from './visits.js';
import { exampleCafe } from './example.js';
import { qrSvg } from './qr.js';
import { keepLang, started } from './store.js';
import { makeHall } from './hall.js';
import { makeSound } from './sound.js';

const $ = id => document.getElementById(id);
const PHONE = { width: 390, height: 844, edge: 12 };

// Two stages open at once must not hear each other, so each one gets its own room, with a key that only this
// screen has. A room that phones have joined is kept through a reload of this tab.
const ROOM_KEPT = 'qadimoon.room';
const secret = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), n => n.toString(16).padStart(2, '0')).join('');
const keptRoom = () => { try { const kept = JSON.parse(sessionStorage.getItem(ROOM_KEPT)); return kept?.length === 2 && kept.every(x => /^[0-9a-f]{16}$/.test(x)) ? kept : null; } catch { return null; } };
const params = new URLSearchParams(location.search);
// Presenter mode (js/present.js) shows this page inside itself and presses its buttons. Its pretend clock stands still.
// Only the one with "hall" in its address has the phones' room: the others come and go with Back.
if (params.has('present')) location.replace(`present.html${location.search}`);
const held = params.has('held') && window.parent !== window;
const keeps = !held || params.has('hall');
const [room, firstKey] = (keeps && keptRoom()) || [secret(), secret()];
const day = params.get('day');
// the next train on the example's clock when it starts (js/demo.js). Phones can get on this one only.
const DEMO_DATE = '2026-12-26', DEMO_TRAIN = day === 'long' ? 560 : 930;
const page = (name, extra = '') => `${name}?demo=1&room=${room}&lang=${language()}${day ? `&day=${encodeURIComponent(day)}` : ''}${held ? '&held=1' : ''}${extra}`;

const channel = new BroadcastChannel(`liwa-demo-${room}`);
const still = matchMedia('(prefers-reduced-motion: reduce)');
let times = 0;
let quick = false; // presenter mode is in a hurry: no rides and no smooth scrolling
const behavior = () => (still.matches || quick ? 'instant' : 'smooth');

// When the phone sends something, a little train carries it across.
channel.onmessage = ({ data }) => {
  if (data?.type === 'visit' || data?.type === 'cancel') { asked.set(data.visit?.id ?? data.id, data.visit ?? null); travel(); }
  if (data?.type === 'ready') { answered(data.ready); if (landed && data.train === landed.trainIn % 1440) { told = data.ready; drawGuide(); } }
  if (data?.type === 'hello' && sent.size) { sent.clear(); } // the board was loaded again: send it everybody once more
  if (data?.type === 'got' && !data.why) heard(data.id);
  if (data?.type === 'clock') { const got = Date.now(); cafeTime = () => data.ms + Date.now() - got; drawGuide(); }
  if (data?.type === 'came' && landed && data.id === landed.id) { welcomed = data.came; drawGuide(); }
  if (data?.type === 'got' && !data.why) { $('wall').classList.remove('lit'); void $('wall').offsetWidth; $('wall').classList.add('lit'); }
};

function travel() {
  if (still.matches || quick) return;
  $('engine').animate([{ insetInlineStart: '0px', opacity: 1 }, { insetInlineStart: 'calc(100% - 34px)', opacity: 1 }], { duration: 900, easing: 'cubic-bezier(.45, 0, .3, 1)', fill: 'forwards' });
}

// ---------- the guide: the next thing to tap, then what the cafe sees ----------

const asked = new Map(); // what the phone has sent: visit id → the visit, or null for a cancel
let landed;              // the visit on the board; null once it was cancelled; undefined before any
let welcomed = false;    // the cafe marked that visit as here
let told = false;        // the cafe tapped "We're ready" for that visit's train
let restarting = false;  // "Start again" was pressed and the phone is loading
let cafeTime = null;     // the demo's pretend clock, as the phone tells it to the board

// The board answered, so it has drawn the change. Bring that part of it into view.
function heard(id) {
  if (!asked.has(id)) return;
  landed = asked.get(id);
  welcomed = told = false;
  drawGuide();
  showArrivals();
}

// Where the visitor's phone is: 'plan', 'coming', 'send' or 'none' (no cafe in this day). null: nothing to say.
function stepNow() {
  if (restarting) return 'plan'; // the old page is still there for a moment
  const page = $('phone').contentDocument, screen = page?.body?.dataset.screen;
  if (!screen || screen === 'now') return null; // the audience's page in the handset, or the day has begun
  if (screen !== 'day') return 'plan';
  if (page.querySelector('#sheet[open] .coming-sheet')) return 'send';
  return page.querySelector('[data-coming]') ? 'coming' : 'none';
}

const clock = minutes => `\u2066${clockText(minutes)}\u2069`;
const trainIn = () => !!cafeTime && trainArrived(landed, dubaiMinutes(cafeTime(), landed.date));

// On the board: 'done' (they are expected), 'in' (their train is here) or 'came'. null: nobody is on it.
// 'told': the cafe said it is ready.
const boardStep = () => (!landed ? null : welcomed ? 'came' : trainIn() ? 'in' : told ? 'told' : 'done');

const BUTTONS = { plan: 'planIt', coming: 'imComing', send: 'send', none: 'stage.again' };
function drawGuide() {
  const step = landed === undefined ? stepNow() : null;
  const board = boardStep(), onCafe = document.body.dataset.view === 'cafe';
  const skips = (board === 'told' || board === 'done') && !!$('phone').contentDocument?.body?.dataset.screen; // the audience's page keeps no pretend clock to move on
  const n = ['plan', 'coming', 'send', 'done', 'in'].indexOf(step ?? board) + 1;
  const text = landed ? t(`guide.${board}`, { people: peopleText(landed.people), time: clock(landed.trainIn), button: t('board.theyCame') })
    : landed === null ? t('guide.gone') : step ? t(`guide.${step}`, { button: t(BUTTONS[step]), place: pick(exampleCafe.name) }) : '';
  // written only when it changes, so a screen reader hears each step once
  const write = (id, words) => { if ($(id).textContent !== words) $(id).textContent = words; };
  write('guide-step', n ? t('guide.step', { n }) : '');
  write('guide-text', text);
  write('guide-look', t(onCafe ? 'guide.back' : 'guide.look'));
  write('guide-skip', landed ? t('guide.skip', { time: clock(landed.expected) }) : '');
  write('guide-ready', t('owner.ready'));
  $('guide').hidden = !text;
  $('guide').classList.toggle('done', !!landed);
  // a wide screen shows both sides, so it never needs this one (css/stage.css)
  // a phone shows one side and one button at a time: see the board, answer the train, see the visitor's phone
  const narrow = innerWidth < 900;
  $('guide-look').hidden = !landed || (onCafe ? board !== 'came' : board === 'came' || board === 'told');
  $('guide-ready').hidden = board !== 'done' || !skips || (narrow && !onCafe);
  $('guide-skip').hidden = board !== 'told' || !skips;
}

// The board dings and speaks here too. A browser wants a tap first, and it may be on this page or on the phone.
const tapped = event => { if (event.isTrusted) $('cafe').contentWindow?.dispatchEvent(new Event('liwa:tap')); };
addEventListener('click', tapped, true);

// The phone draws its own screens: look again whenever one changes.
function watchPhone() {
  restarting = false;
  const page = $('phone').contentDocument;
  page?.addEventListener('click', tapped, true);
  if (page?.body) new MutationObserver(() => { drawGuide(); leadToComing(); }).observe(page.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-screen', 'open'] });
  drawGuide();
}

// The plan is longer than the phone: bring "I'm coming" into view once, after a look at the plan.
let led = false, leading = 0;
function leadToComing() {
  if (stepNow() !== 'coming') { if (stepNow() === 'plan') led = false; return; }
  if (led) return;
  led = true;
  if (quick) lead(); else leading = setTimeout(lead, 900);
}
function lead() {
  leading = 0;
  const view = $('phone').contentWindow, at = view?.document.querySelector('[data-coming]');
  if (stepNow() !== 'coming' || !at) return;
  const box = at.getBoundingClientRect();
  view.scrollTo({ top: view.scrollY + box.top - view.innerHeight * .45, behavior: behavior() });
}

// The board starts with the owner's buttons; who is coming is below them. Scroll to their train ("15:30 train, 4 people")
// and keep it in view. Once that train is in, the first arrival matters more: "They came" is beside it.
function showArrivals(here = boardStep() === 'in') {
  const view = $('cafe').contentWindow, page = view?.document;
  const totals = page?.querySelector('#owner-sum .trains'), first = page?.querySelector('#lines .line:not(.blank)');
  if (!(landed || sent.size) || !totals || !first || !view.innerHeight) return; // on a phone the board may not be on screen yet
  const from = totals.getBoundingClientRect().top + view.scrollY - 12, to = first.getBoundingClientRect().bottom + view.scrollY + 16;
  view.scrollTo({ top: here ? Math.max(from, to - view.innerHeight) : from, behavior: behavior() });
}

// ---------- phones in the room: "Fill the train" (js/hall.js) ----------

const sound = makeSound({ name: 'stage', start: true });
let live = false;       // our server lets phones in
let asking = false;     // the button was pressed and we wait for the server
let hallRoom = room, hallKey = firstKey; // the code on the wall
let emptying = false;   // "Start again" was pressed and our server has not said yes yet
let missed = 0;         // how many times in a row our server did not answer
let mending = 0;        // our server started again: until then, the phones are still getting back on
let sent = new Map();   // the visits we have passed on to the board: id → what we sent
const TRIP = { place: exampleCafe.id, date: DEMO_DATE, train: DEMO_TRAIN };
const toBoard = message => channel.postMessage(message);

async function askRoom(method = 'GET', path = '', body) {
  const [name, key] = [hallRoom, hallKey];
  const answer = await fetch(`api/rooms/${name}${path}`, { method, cache: 'no-store', signal: AbortSignal.timeout(4000),
    headers: { 'X-Board-Key': key, ...(body && { 'Content-Type': 'application/json' }) }, body: body && JSON.stringify(body) }).catch(() => null);
  missed = answer?.ok ? 0 : missed + 1;
  if (name !== hallRoom) return null; // an answer about a code that is no longer on the wall
  if (answer?.status === 404 && live && path === '') { // the server started again: open the room again. keepUp tells it how far we were.
    mending = Date.now() + 10000;
    if (method === 'GET') await askRoom('POST', '', TRIP);
  }
  if (answer?.status === 403) newCode(); // somebody else has this one
  return answer?.ok ? answer.json().catch(() => null) : null;
}

function newCode() {
  [hallRoom, hallKey] = [secret(), secret()];
  mending = 0;
  if (!live) return;
  keepRoom();
  hall.words(joinHref());
}
const keepRoom = () => { try { sessionStorage.setItem(ROOM_KEPT, JSON.stringify([hallRoom, hallKey])); } catch { /* private mode: a reload starts a new room */ } };

// What the server has: before the train leaves it only fills the windows, afterwards it is on the board too.
function seat(visits) {
  if (!Array.isArray(visits) || emptying) return;
  if (Date.now() < mending) visits = [...visits, ...hall.on.filter(was => !visits.some(v => v.id === was.id))];
  hall.seats(visits);
  if (hall.step === 'boarding') return;
  const fresh = visits.filter(v => sent.get(v.id) !== JSON.stringify(v));
  if (fresh.length) toBoard({ type: 'visits', visits: fresh });
  for (const id of sent.keys()) if (!visits.some(v => v.id === id)) toBoard({ type: 'cancel', id });
  sent = new Map(visits.map(v => [v.id, JSON.stringify(v)]));
}

async function openRoom() {
  if (live) return true;
  const answer = await askRoom('POST', '', TRIP) ?? await askRoom('POST', '', TRIP);
  if (!Array.isArray(answer?.visits)) return false; // no server or no signal: ask again the next time the button is pressed
  live = true;
  keepRoom();
  setTimeout(keepUp, 900);
  return true;
}

// Every moment: who is on the train, and does our server agree with this screen? Whatever did not arrive is sent
// again until it does, so one lost message can never leave the phones behind.
async function keepUp() {
  if (emptying) await empty();
  else if (!hall.busy) {
    const answer = await askRoom();
    seat(answer?.visits);
    if (answer && !emptying && !hall.busy && hall.step !== 'boarding' && answer.step !== hall.step) await tellStep(hall.step);
  }
  hall.trouble(missed > 2);
  setTimeout(keepUp, 900);
}

// "Start again": everybody gets off. Until our server has said yes, nobody from before may come back.
async function empty() { if (await askRoom('POST', '', TRIP) && await tellStep('boarding')) emptying = false; }

// The link leaves out our language: each phone opens it in its own.
const joinHref = () => new URL(`join.html?demo=1&live=1&room=${hallRoom}${day ? `&day=${encodeURIComponent(day)}` : ''}`, location.href).href;

async function openQr() {
  if (asking) return;
  asking = true;
  const ready = await openRoom();
  asking = false;
  if (!ready) return showQr();
  // everybody gets on the same train, so the stage goes back to before it arrives
  if (hall.step === 'boarding') resetStage();
  hall.open(joinHref(), DEMO_TRAIN);
}

const tellStep = step => askRoom('POST', '/step', { step });
const hall = makeHall($('hall'), {
  async go() {
    if (hall.busy) return;
    hall.busy = true;
    seat((await askRoom())?.visits); // whoever tapped in the last second gets on too
    await hall.go();
    hall.busy = false;
    if (hall.step !== 'left') return; // "Start again" or "New code" while it was pulling out
    tellStep('left');
    seat((await askRoom())?.visits);
  },
  ready() {
    toBoard({ type: 'ready', date: landedDate(), train: hall.trainIn(), ready: true });
    answered(true);
  },
  async again() { await startAgain(); hall.open(joinHref(), DEMO_TRAIN); },
  // somebody plays with the code: a new one, with nobody on it
  async fresh() {
    resetStage();
    emptying = false;
    hall.to('boarding');
    hall.seats([]);
    newCode();
    await askRoom('POST', '', TRIP);
    hall.open(joinHref(), DEMO_TRAIN);
  },
  board() { $('hall').close(); showView('cafe'); requestAnimationFrame(() => showArrivals()); },
  close() { $('hall').close(); },
}, sound);
const landedDate = () => JSON.parse([...sent.values()][0] ?? '{}').date;

// The cafe is ready (or took it back), from the hall's own button or from the board's.
function answered(on) {
  if (!live || hall.step === 'boarding') return;
  hall.to(on ? 'ready' : 'left');
  tellStep(hall.step);
}

function showQr() {
  const href = new URL(page('join.html'), location.href).href;
  $('qr-box').replaceChildren(
    el('h2', { id: 'qr-title' }, t('audience.titleDemo')),
    el('div', { class: 'qr-code' }, qrSvg(href, t('audience.code', { link: href }))),
    el('p', {}, t('audience.demoOnly')),
    el('div', { class: 'qr-actions' },
      el('button', { class: 'qr-button main', type: 'button', onclick: tryOnPhone }, t('audience.tryPhone')),
      el('a', { class: 'qr-button', href, target: '_blank', rel: 'noopener' }, t('audience.openHere')),
      el('button', { class: 'qr-button', type: 'button', onclick: () => $('qr-box').close() }, t('close'))));
  if (!$('qr-box').open) $('qr-box').showModal();
}

// The handset becomes an audience member's phone. "Start again" brings the visitor's app back.
function tryOnPhone() {
  $('qr-box').close();
  $('phone').contentWindow.location.replace(page('join.html', `&again=${++times}`));
  showView('phone');
}

async function startAgain() {
  resetStage();
  if (!live) return;
  emptying = true;
  mending = 0;
  hall.to('boarding');
  await empty();
}

function resetStage() {
  sent.clear();
  channel.postMessage({ type: 'reset' });
  asked.clear();
  landed = undefined;
  restarting = true;
  welcomed = told = false;
  cafeTime = null;
  $('cafe').contentWindow.scrollTo(0, 0);
  $('phone').contentWindow.location.replace(page('index.html', `&again=${++times}`));
  $('engine').getAnimations().forEach(a => a.cancel());
  showView('phone');
}

// One panel at a time on a phone, so the board is not a long scroll away from the handset.
function showView(next) {
  document.body.dataset.view = next;
  $('show-phone').setAttribute('aria-pressed', String(next === 'phone'));
  $('show-cafe').setAttribute('aria-pressed', String(next === 'cafe'));
  drawGuide();
  if (next === 'cafe') requestAnimationFrame(() => showArrivals());
}

// The phone is drawn at its real size, then made smaller or bigger to fit this screen.
function fit() {
  const narrow = innerWidth < 900;
  // on a phone, leave room for the tabs above and the buttons below (they wrap, so measure them)
  const space = narrow ? innerHeight - $('tabs').offsetHeight - $('guide').offsetHeight - document.querySelector('.track').offsetHeight - 36 : innerHeight - 28;
  const across = narrow ? innerWidth - 24 : Infinity;
  const size = Math.max(0.2, Math.min(1.35, space / (PHONE.height + 2 * PHONE.edge), across / (PHONE.width + 2 * PHONE.edge)));
  $('handset').style.setProperty('--size', size.toFixed(4));
}

function words() {
  document.documentElement.lang = language();
  document.documentElement.dir = language() === 'ar' ? 'rtl' : 'ltr';
  document.title = $('stage-title').textContent = t('stage.title');
  $('from').textContent = $('phone').title = t('stage.phone');
  $('to').textContent = $('cafe').title = t('stage.cafe');
  $('show-phone').textContent = t('stage.phone');
  $('show-cafe').textContent = t('stage.cafe');
  $('again').replaceChildren(icon('again'), t('stage.again'));
  $('qr').replaceChildren(icon('qr'), t('hall.open'));
  if (live) hall.words();
  if ($('qr-box').open) showQr();
  const other = language() === 'en' ? 'ar' : 'en';
  drawBack(document.querySelector('.track'), './', true);
  $('lang').textContent = other === 'ar' ? 'عربي' : 'EN';
  $('lang').title = t('otherLanguage'); // its name is the word you see, for voice control
  $('lang').lang = other;
  drawGuide();
}

// Language is one choice for the whole stage. The two pages are iframes, so a small message
// carries the choice across without reloading them (a reload would lose the demo's state).
function tellLang(lang, except = null) {
  for (const frame of [$('phone'), $('cafe')]) {
    if (frame !== except) frame.contentWindow?.postMessage({ type: 'lang', lang }, '*');
  }
}

addEventListener('message', event => {
  const lang = event.data?.lang;
  if (event.data?.type !== 'lang' || !['en', 'ar'].includes(lang)) return;
  const from = [$('phone'), $('cafe')].find(frame => frame.contentWindow === event.source);
  if (!from) return;
  if (lang !== language()) { setLanguage(lang); keepLang(lang); words(); fit(); }
  tellLang(lang, from);
});

setLanguage(params.get('lang') ?? (navigator.language?.startsWith('ar') ? 'ar' : 'en'));
words();
showView(params.get('view') === 'cafe' ? 'cafe' : 'phone');
fit();
started();
$('phone').addEventListener('load', watchPhone);
$('cafe').src = page('board.html');
$('phone').src = page('index.html');
$('again').addEventListener('click', startAgain);
$('qr').addEventListener('click', openQr);
$('hall').addEventListener('close', () => $('qr').focus());
if (keeps && keptRoom()) openRoom(); // this tab was loaded again: the phones that scanned are still here
$('qr-box').addEventListener('close', () => $('qr').focus());
$('show-phone').addEventListener('click', () => showView('phone'));
$('show-cafe').addEventListener('click', () => showView('cafe'));
$('lang').addEventListener('click', () => {
  setLanguage(language() === 'en' ? 'ar' : 'en');
  keepLang(language());
  words();
  fit(); // the buttons' words changed width
  tellLang(language());
});
$('guide-look').addEventListener('click', () => {
  const next = document.body.dataset.view === 'cafe' ? 'phone' : 'cafe';
  showView(next);
  $(`show-${next}`).focus();
});
// The cafe answers the whole train. On a phone, turn to the visitor's side: that is where it shows.
$('guide-ready').addEventListener('click', () => {
  if (!landed) return;
  toBoard({ type: 'ready', date: landed.date, train: landed.trainIn % 1440, ready: true });
  told = true;
  answered(true);
  if (innerWidth < 900) showView('phone'); else drawGuide();
  $('guide-skip').focus();
});
// Their train gets in and they walk in: the phone leads the pretend clock, and the board follows it.
$('guide-skip').addEventListener('click', () => {
  if (!landed) return;
  $('phone').contentWindow.postMessage({ type: 'skip', minute: landed.expected }, location.origin);
  if (innerWidth < 900) showView('cafe'); // "They came" is tapped on the board
  showArrivals(true);
  $('cafe').contentDocument.querySelector('#lines .line:not(.blank) .mark')?.focus({ preventScroll: true }); // this button is about to go
});
setInterval(() => { if (['done', 'told'].includes(boardStep())) drawGuide(); }, 1000); // the pretend clock also runs by itself
addEventListener('resize', () => { fit(); drawGuide(); });
new ResizeObserver(fit).observe($('guide')); // its words take one line or two

// What js/present.js needs to know and do. Everything else it does with the buttons on the page.
if (held) {
  document.body.classList.add('held');
  window.stage = {
    // where the story is: 'plan', 'coming', 'send', 'done', 'told', 'in' or 'came'. Anything else: off the story.
    get step() { return landed === null ? 'gone' : landed === undefined ? stepNow() : boardStep(); },
    get leading() { return leading !== 0; },
    hurry(on) {
      quick = on;
      if (!on) return;
      if (leading) { clearTimeout(leading); lead(); }
      showArrivals(['in', 'came'].includes(boardStep()));
    },
    // a page still changes a little after a step ("They know we're ready"): the same place on it once all is still
    align() { if (stepNow() === 'coming' && landed === undefined) lead(); showArrivals(['in', 'came'].includes(boardStep())); },
  };
}
