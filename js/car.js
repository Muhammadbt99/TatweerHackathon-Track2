// "Coming by car?": somebody who drives has no train to miss, so they need no plan for the day. They only tell a
// cafe when they get there and how many they are. It lands on the same board as a tap from the train.
import { el, icon } from './dom.js';
import { drawBack } from './back.js';
import { t, pick, dateText, setLanguage, language, peopleText, phoneShown } from './words.js';
import { isDemo, load, save, started } from './store.js';
import { now } from './clock.js';
import { addDays, clockText } from './time.js';
import { loadData } from './data.js';
import { startDemo } from './demo.js';
import { exampleCafe } from './example.js';
import { visitStart } from './planner.js';
import { cafeNow, makeCarVisit, newId, todaysSays, withOwnerSays } from './visits.js';
import { reviewCard } from './reviews.js';
import { keepLater, notSent, readLater } from './not-sent.js';
import { timeFlaps } from './flaps.js';
import { post } from './post.js';
import { buildScene, setHour } from './scene.js';
import { BIGGER, MOST } from './rules.js'; // BIGGER only where they phone: no board to fill
import { callLink, canWrite, instagramButton, visitMessage, whatsappLink } from './messages.js';

const $ = id => document.getElementById(id);
const STEP = 15, FIRST = 6 * 60, LAST = 27 * 60 + 45, // the cafe's day ends at 04:00
   DAYS = 7,
  STAY = 15; // at least this long before they close
const params = new URLSearchParams(location.search);
const time = minutes => `⁦${clockText(minutes)}⁩`; // times read left to right, even inside Arabic

let cafes = null;  // the places that can receive a visit now, then the ones to phone
let screens = [];  // the ids of the first kind
let speak = null;  // the language of the words to say, if they picked one
let unheard = false; // our server gave no answer (no internet), which is not the same as no cafe having a screen
let form = null;   // { place, date, at, people }
let sent = null;   // { id, visit, came, ready } once it is on their board
let trying = null; // the secret number of a send that failed, so trying again never makes two
let undo = null;   // "Don't send", for a tap that may have landed all the same: taken back once there is a signal
let said = {};     // what the owners said about today, on their boards
let busy = false, why = null;
const keepWaiting = (visit = null) => { if (!isDemo) keepLater({ send: visit, undo }); }; // so a tap still goes if this page is closed

// The quarter hours still to come on a day, from what the clock says now.
const openAt = (place, date, at) => visitStart(place, date, at, STAY, 0) !== null;
function slots(date) {
  const clock = cafeNow(now()), from = date === clock.date ? Math.max(FIRST, Math.ceil((clock.minutes + 1) / STEP) * STEP) : FIRST;
  const out = [];
  for (let at = from; at <= LAST; at += STEP) if (at < 24 * 60 || openAt(cafes.find(p => p.id === form.place), date, at)) out.push(at); // after midnight only where they are open
  return out;
}
const days = () => Array.from({ length: DAYS }, (_, i) => addDays(cafeNow(now()).date, i)).filter(d => slots(d).length);

function tidy() { // a time that has passed while the page was open moves on
  const all = days();
  if (!all.includes(form.date)) form.date = all[0];
  const free = slots(form.date);
  if (!free.includes(form.at)) form.at = free.find(at => at >= form.at) ?? free[0];
}

const choose = (word, key, options, number = true) => {
  const box = el('select', { onchange: () => { form[key] = number ? Number(box.value) : box.value; why = null; keepWaiting(); // a send that failed keeps its number: the next one replaces it, never adds to it
     draw(key); }, 'data-key': key },
    options.map(([value, words]) => el('option', { value: String(value), selected: value === form[key] }, words)));
  return el('label', { class: 'car-pick' }, el('span', {}, t(`car.${word}`)), box);
};

function card(visit) {
  const flaps = timeFlaps();
  flaps.set(visit.expected);
  return el('div', { class: 'join-card stamped' },
    el('p', { class: 'join-train' }, `${t('board.car')} · ${dateText(visit.date)}`),
    el('p', { class: 'join-when' }, el('span', { class: 'sr' }, time(visit.expected)), flaps.node),
    el('p', { class: 'join-group' }, peopleText(visit.people)),
    el('p', { class: 'stamp' }, icon('check'), stampText()));
}
const stampText = () => t(sent.came ? 'hereNow' : sent.ready ? 'cafeReady' : 'onBoard');
const nameOf = id => pick(cafes?.find(p => p.id === id)?.name ?? (id === exampleCafe.id ? exampleCafe.name : id));

function draw(focus = null) {
  const lang = language();
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.title = `${t('car.title')} · ${t('appName')}`;
  drawBack($('lang').parentNode, './', true);
  Object.assign($('lang'), { textContent: lang === 'en' ? 'عربي' : 'EN', lang: lang === 'en' ? 'ar' : 'en', title: t('otherLanguage') });
  $('ask').replaceChildren(icon('car'), t('board.car'));
  $('ask').hidden = !sent && !!form?.place && !screens.includes(form.place); // on the phone it doesn't matter how they come
  $('place').textContent = sent ? nameOf(sent.visit.place) : t('car.title');
  document.body.classList.toggle('ready', !!sent?.ready && !sent.came);
  const show = (...children) => $('body').replaceChildren(...children.filter(Boolean));
  const problem = () => (why === 'offline' && !sent ? el('p', { class: 'join-problem', role: 'status' }, `${t('waiting')}. ${t('waitingWhy')}`) : why && el('p', { class: 'join-problem', role: 'alert' }, why === 'past' ? notSent('past') : t(why === 'came' ? 'alreadyCame' : why === 'nobody' ? 'noBoard' : why === 'busy' ? 'join.busy' : 'noReach'),
    why === 'nobody' && ' ', why === 'nobody' && el('a', { href: `board.html${location.search}`, target: '_blank' }, t('openExample'))));

  if (sent) {
    const news = !sent.came && sent.visit.date === cafeNow(now()).date && said[sent.visit.place];
    show(card(sent.visit), sent.cancel ? el('p', { class: 'join-problem', role: 'status' }, t('cancelLater')) : problem(),
      ['busy', 'closed'].includes(news?.status) && el('p', { class: 'join-problem', role: 'status' },
        t(news.status === 'closed' ? 'ownerSays.isClosed' : 'ownerSays.isBusy', { place: nameOf(sent.visit.place) }), news.note && [' ', el('q', { dir: 'auto' }, news.note)]),
      sent.came && !sent.reviewed && review(),
      sent.came && el('button', { class: 'link wide', type: 'button', onclick: () => { sent = null; save('car', null); draw('send'); } }, t('car.another')),
      !sent.came && el('button', { class: 'link wide', type: 'button', disabled: busy, onclick: cancel }, t('cancelVisit')), el('p', { class: 'join-note' }, t('car.note')));
  } else if (!cafes.length) {
    show(el('p', { class: 'join-note', role: unheard ? 'alert' : null }, t(unheard ? 'noReach' : 'car.none')),
      el('a', { class: 'big', href: `./?by=car&lang=${lang}#train` }, t('car.plan')),
      el('a', { class: 'link wide', href: `food.html?lang=${lang}` }, t('car.eat')),
      el('a', { class: 'link wide', href: `car.html?demo=1&lang=${lang}` }, t('car.example')));
  } else {
    tidy();
    const place = cafes.find(p => p.id === form.place), today = cafeNow(now()).date;
    const byPhone = !screens.includes(place.id);
    if (!byPhone) form.people = Math.min(form.people, MOST);
    const open = openAt(place, form.date, form.at);
    show(!byPhone && el('p', { class: 'join-note' }, t('car.lede')),
      cafes.length > 1 ? choose('cafe', 'place', cafes.map(p => [p.id, screens.includes(p.id) || !p.town || /Liwa/.test(p.town) ? pick(p.name) : `${pick(p.name)}${t('comma')}${lang === 'ar' ? p.townAr : p.town}`]), false) : el('p', { class: 'join-train car-cafe' }, pick(place.name)),
      el('div', { class: 'car-picks' },
        choose('day', 'date', days().map(d => [d, d === today ? t('todayWord') : dateText(d, lang, false)]), false),
        choose('at', 'at', slots(form.date).map(at => [at, time(at)])),
        choose('people', 'people', [...Array.from({ length: MOST }, (_, i) => i + 1), ...(byPhone ? BIGGER : [])].map(n => [n, String(n)]))),
      !byPhone && form.people === MOST && el('p', { class: 'join-note' }, t('car.more'), place.phone && [' ', el('a', { href: callLink(place.phone), dir: 'ltr' }, place.phone)]),
      !open && el('p', { class: 'join-problem' }, t('car.closed', { place: pick(place.name) })), problem(),
      ...(byPhone ? toSay(place, open) : [
      el('button', { class: 'big join-send', type: 'button', disabled: busy || !open, onclick: send }, icon('bell'), busy ? t('sending') : t(why === 'offline' ? 'retry' : 'imComing')),
      why === 'offline' && el('button', { class: 'link wide', type: 'button', disabled: busy, onclick: dontSend }, t('dontSend')),
      el('p', { class: 'join-note' }, t('car.note')),
      el('p', { class: 'join-note' }, t('steps'), place.phone && [' ', el('a', { href: callLink(place.phone) }, t('stepsAsk'))])]));
  }
  if (focus) $('body').querySelector(focus === 'send' ? '.join-send' : focus === 'cancel' ? '.link' : `[data-key="${focus}"]`)?.focus();
}

// No screen there, only a phone: the words to say, and the button that calls. Nothing is sent to us.
function toSay(place, open) {
  const lang = speak ?? language(), words = visitMessage(place, form, form.at, lang);
  return [
    open && el('div', { class: 'car-say' },
      el('div', { class: 'car-tongues' }, ['ar', 'en'].map(l => el('button', { type: 'button', lang: l, 'data-key': `say-${l}`, 'aria-pressed': String(l === lang), onclick: () => { speak = l; draw(`say-${l}`); } }, l === 'ar' ? 'العربية' : 'English'))),
      el('p', { lang, dir: lang === 'ar' ? 'rtl' : 'ltr' }, words)),
    open && (place.whatsapp ? el('a', { class: 'big', target: '_blank', rel: 'noopener', href: whatsappLink(place.whatsapp, words) }, t('openWhatsApp'))
      : !place.phone ? instagramButton(place, () => words)
      : el('a', { class: 'big', href: callLink(place.phone) }, t('callInstead', { phone: `\u2066${phoneShown(place.phone)}\u2069` }))),
    open && el('p', { class: 'join-note' }, t(place.whatsapp ? 'tellIntro' : place.phone ? 'tellCall' : 'tellInstagram')),
    el('a', { class: 'link wide', href: `./?by=car&lang=${language()}#train` }, t('car.plan')),
    el('a', { class: 'link wide', href: `car.html?demo=1&lang=${language()}` }, t('car.example')),
  ];
}

function review() {
  const box = reviewCard(sent.id, nameOf(sent.visit.place), () => { sent = { ...sent, reviewed: true }; save('car', sent); });
  box.querySelector('h3').setAttribute('aria-level', '2'); // here it comes straight after the page's own heading
  return box;
}

// Sent with no signal: whoever drives should not have to tap again. A new choice, or "Don't send", stops it, and
// send() never sends a time that has passed.
async function onceOnline() {
  if (undo) {
    const id = undo, over = () => { if (undo === id) undo = null; if (!isDemo) keepLater({ send: readLater(cafeNow(now())).send, undo }); };
    await post.cancel({ id }).then(over, error => { if (error.why === 'came') over(); });
  }
  if (sent?.cancel && !busy) await cancel();
  if (why === 'offline' && !sent) await send(null);
}
function dontSend() {
  undo = trying; trying = why = null;
  keepWaiting();
  draw('send');
  onceOnline();
}

async function send(pressed) {
  if (busy) return;
  const { date, at } = form;
  tidy();
  if (form.date !== date || form.at !== at) { why = pressed ? null : 'past'; if (!pressed) { undo = trying; trying = null; } keepWaiting(); draw('at'); return; } // left open too long: show the new time first
  const visit = makeCarVisit({ id: trying ??= newId(), ...form, demo: isDemo });
  busy = true;
  keepWaiting(visit);
  if (pressed) { why = null; draw(); }
  try {
    await post.send(visit);
    if (trying !== visit.id) { busy = false; undo = visit.id; keepWaiting(); draw(); onceOnline(); return; } // "Don't send", pressed while it was on its way
    sent = { id: visit.id, visit, came: false, ready: false };
    trying = why = null;
    save('car', sent);
    keepWaiting();
    $('say').textContent = t('onBoard');
  } catch (error) { why = error.unsure ? 'offline' : error.why; if (why !== 'offline') keepWaiting(); }
  busy = false;
  if (!pressed && why === 'offline') return; // still no signal: nothing to redraw under their finger
  draw(!pressed ? null : sent ? 'cancel' : 'send');
}

async function cancel(pressed = null) {
  if (busy) return;
  const id = sent.id, waited = sent.cancel;
  busy = true; why = null;
  try {
    await post.cancel(sent.visit);
    sent = null;
    save('car', null);
    $('say').textContent = t('cancelled');
  } catch (error) {
    why = error.unsure ? 'offline' : error.why;
    if (sent?.id === id) { sent = { ...sent, cancel: why === 'offline', came: sent.came || why === 'came' }; save('car', sent); } // no signal: onceOnline() cancels it
  }
  busy = false;
  if (!pressed && waited && sent?.cancel) return; // still no signal
  draw(pressed ? (sent ? 'cancel' : 'send') : null);
}

async function start() {
  setLanguage(params.get('lang') ?? load('lang') ?? (navigator.language?.startsWith('ar') ? 'ar' : 'en'));
  startDemo();
  $('lang').addEventListener('click', () => { setLanguage(language() === 'en' ? 'ar' : 'en'); save('lang', language()); draw(); $('lang').focus(); });
  const [data, boards] = await Promise.all([loadData().catch(() => null), isDemo ? [] : post.boards()]);
  const joined = boards.failed ? load('boards') ?? [] : boards; // no signal: the cafes we knew of
  unheard = !!boards.failed && !joined.length;
  if (unheard) { // a call needs no internet, so the places with a phone still show. Ask quietly for the screens; start again only if there is one and they have touched nothing
    let touched = false, timer = 0;
    for (const what of ['pointerdown', 'keydown', 'change']) addEventListener(what, () => { touched = true; });
    const again = async () => {
      const now = await post.boards();
      if (now.failed) return;
      clearInterval(timer);
      removeEventListener('online', again);
      if ((now.length || !cafes.length) && !touched) location.reload();
    };
    addEventListener('online', again);
    timer = setInterval(again, 20000);
  }
  if (!isDemo && !boards.failed) save('boards', [...boards]);
  const base = isDemo ? [exampleCafe] : (data?.places ?? []).filter(p => joined.includes(p.id));
  const kept = load('car'), clock = cafeNow(now());
  if (kept?.visit?.date >= clock.date) sent = kept; else if (kept) save('car', null);
  screens = base.map(p => p.id);
  // where no screen is on, a phone call still tells them
  const rank = p => 4 * Number(unheard && !!p.phone) + 2 * Number(!!p.ownerAgreed) + Number((p.nearestStation ?? p.station) === 'liwa');
  const phoned = isDemo ? [] : [...(data?.places ?? []), ...(data?.eat ?? []).filter(p => p.hours)].filter(p => canWrite(p) && p.status !== 'closed' && !screens.includes(p.id))
    .sort((a, b) => rank(b) - rank(a)); // a place that said yes comes first, then the ones in Liwa; with no internet, the ones to call
  cafes = [...base, ...phoned];
  const wants = new URLSearchParams(location.hash.slice(1)), asked = wants.get('place'), many = Number(wants.get('people'));
  form = { place: cafes.find(p => p.id === asked)?.id ?? cafes[0]?.id, date: clock.date, at: Math.ceil((clock.minutes + 60) / STEP) * STEP, people: BIGGER.includes(many) || (many >= 1 && many <= MOST && Number.isInteger(many)) ? many : 2 };
  // open on a time when the place is open, tomorrow if it has shut for today
  const place = cafes.find(p => p.id === form.place);
  const day = wants.get('date'), hour = Math.ceil(Number(wants.get('at')) / STEP) * STEP; // from food.html: the time they chose there
  if (place && days().includes(day) && slots(day).includes(hour)) Object.assign(form, { date: day, at: hour });
  else for (const date of place ? days() : []) {
    const free = slots(date).filter(m => (date !== clock.date || m >= form.at) && openAt(place, date, m));
    const at = free.find(m => m >= 10 * 60) ?? free[0]; // looked at in the night, nobody means six in the morning
    if (at !== undefined) { Object.assign(form, { date, at }); break; }
  }
  const later = isDemo ? {} : readLater(clock); // tapped with no signal, and the page was closed
  undo = later.undo ?? null;
  if (later.past) why = 'past';
  else if (later.send && !sent && screens.includes(later.send.place)) {
    const { place: at, date, expected, people, id } = later.send;
    form = { place: at, date, at: expected, people };
    trying = id;
    why = 'offline';
  }
  if (later.past) keepWaiting();
  draw();
  if (undo || why === 'offline' || sent?.cancel) onceOnline();
  addEventListener('online', onceOnline);
  setInterval(onceOnline, 20000); // a phone often says it is online when it is not
  post.follow?.(news => {
    if (sent?.id !== news.id) return;
    if ((news.ready && !sent.ready) || (news.came && !sent.came)) navigator.vibrate?.(200);
    sent = { ...sent, came: !!news.came, ready: !!news.ready };
    save('car', sent);
    draw();
    $('say').textContent = stampText();
  }, sent ? [sent] : []);
  // "Closed today", said on the cafe's own board
  if (base.length) post.ownerNews?.(says => {
    if (!says) return;
    const { date } = cafeNow(now()), heard = todaysSays(says, date);
    if (JSON.stringify(heard) === JSON.stringify(said)) return;
    said = heard;
    cafes = [...withOwnerSays({ places: base }, said, date).places, ...phoned];
    if (!busy) draw(document.activeElement?.dataset?.key ?? null);
  });
  // a phone has no room beside the form, so the desert is only drawn on a wide screen
  const wide = matchMedia('(min-width: 900px)'), scene = () => { const view = document.getElementById('view'); if (wide.matches && !view.childElementCount) { buildScene(view); setHour(view, 17); } };
  scene();
  wide.addEventListener('change', scene);
  started();
}

start();
