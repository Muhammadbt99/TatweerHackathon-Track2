// Audience mode: someone at a live demo scans the owner's QR code and says "I'm coming" to one place,
// on the next train, in two taps (how many of you, then the button). It is the same visit as
// js/coming.js sends, through the same post, but always with demo: true. The board shows it, marked as
// a demo, and our server never counts it (visits.py).
//
//   join.html#place=palm-cafe&door=...   on our server; the door is the short code in the owner's QR code
//   join.html?demo=1&room=...            in the example: over the stage's BroadcastChannel, this browser only
import { el, icon } from './dom.js';
import { drawBack } from './back.js';
import { t, pick, setLanguage, language, peopleText } from './words.js';
import { isDemo, load, save, started } from './store.js';
import { now } from './clock.js';
import { clockText } from './time.js';
import { loadData } from './data.js';
import { startDemo } from './demo.js';
import { exampleCafe, withExample } from './example.js';
import { cafeNow, makeVisit, newId, nextTrain } from './visits.js';
import { timeFlaps } from './flaps.js';
import { post } from './post.js';

const $ = id => document.getElementById(id);
const TRIES = 8;        // at a live demo, when our server says "one moment"
const LOST = 3;         // ... and when the hall's signal drops the tap. The visit keeps its id, so it can't count twice
const BACK = 4;         // ... and when the big screen is only just back from behind the slides
const GIVE_UP = 120000; // milliseconds a phone keeps trying to get back on after our server lost it
const MOST = 6; // buttons for 1 to 6 people; a bigger group is not a demo
const link = new URLSearchParams(location.hash.slice(1));
const params = new URLSearchParams(location.search);
const time = minutes => `⁦${clockText(minutes)}⁩`; // times read left to right, even inside Arabic
const group = n => peopleText(n);
const WHY = { key: 'join.closed', gone: 'join.gone', busy: 'join.busy', nobody: 'join.nobody', came: 'alreadyCame' };

let data = null, place = null;
let people = 2, busy = false, why = null;
let sent = null;  // { id, visit } once it is on the board
let news = null;   // on a phone at a live demo: { step, people }, how far the big screen is (js/hall.js)
let lost = 0;       // since when our server does not know this phone
let trying = null; // the secret number of a send that failed, so trying again never makes two

const key = () => `join.${place.id}`;

// A phone at a live demo may drop this page while it is in a pocket, and the demo keeps nothing. So its one tap
// stays in this tab: without it, a second tap would count twice and the first could not be taken back.
const live = isDemo && params.has('live'), KEPT = `qadimoon.join.${params.get('room')}`;
const kept = () => { try { return live ? JSON.parse(sessionStorage.getItem(KEPT)) : load(key()); } catch { return null; } };
const keep = value => { save(key(), value); if (live) try { sessionStorage.setItem(KEPT, JSON.stringify(value)); } catch { /* private mode */ } };

function draw(focus = null) {
  document.documentElement.lang = language();
  document.documentElement.dir = language() === 'ar' ? 'rtl' : 'ltr';
  document.title = `${t('join.title')} · ${pick(place?.name) || t('appName')}`;
  $('place').textContent = pick(place?.name);
  $('ask').replaceChildren(icon('train'), t('join.ask'));
  const other = language() === 'en' ? 'ar' : 'en';
  if (parent === window) drawBack($('lang').parentNode, './', true); // not inside the stage's phone
  $('lang').textContent = other === 'ar' ? 'عربي' : 'EN';
  $('lang').lang = other;
  $('lang').title = t('otherLanguage'); // its name is the word you see, for voice control

  if (!place || !data) return show(el('p', { class: 'join-problem' }, t(place ? 'loadError' : 'join.badLink')),
    !place && parent === window && el('a', { class: 'link wide', href: `car.html?lang=${language()}` }, t('car.title')));
  const station = pick(data.stations.find(s => s.id === place.nearestStation)?.name);
  document.body.classList.toggle('ready', !!sent && news?.step === 'ready');
  if (sent) return show(card(sent.visit, station, true), news && el('p', { class: 'join-news', role: 'status' }, newsText()), el('button', { class: 'link wide', type: 'button', onclick: cancel }, t('cancelVisit')), note());
  const plan = nextTrain(place, data, clock(), people);
  if (!plan) return show(el('p', { class: 'join-problem' }, t('join.noTrain', { station })));
  const visit = makeVisit({ id: 'x', place: place.id, trip: plan.trip, begin: plan.begin, demo: true });
  show(card(visit, station),
    el('fieldset', { class: 'join-people' }, el('legend', {}, t('join.howMany')),
      el('div', { class: 'chips' }, Array.from({ length: MOST }, (_, i) => i + 1).map(n =>
        el('button', { type: 'button', 'aria-pressed': String(n === people), onclick: () => { people = n; draw(n); } }, String(n))))),
    why && el('p', { class: 'join-problem' }, t(WHY[why] ?? 'noReach')),
    el('button', { class: 'big join-send', type: 'button', disabled: busy, onclick: send }, icon('bell'), busy ? t('sending') : t('join.send')),
    note());
  if (typeof focus === 'number') $('body').querySelector(`.chips button:nth-child(${focus})`)?.focus();
  if (focus === 'send') $('body').querySelector('.join-send')?.focus();
}

// At a live demo everybody gets on the same train, however long the page was open before they tapped.
let opened = 0;
const clock = () => cafeNow(live ? opened : now());

const show = (...children) => $('body').replaceChildren(...children.filter(Boolean));
const note = () => el('p', { class: 'join-note' }, t('join.note'));

// A piece of the cafe's board: the train, when you would be there, and how many of you.
function card(visit, station, stamped = false) {
  const flaps = timeFlaps();
  flaps.set(visit.expected);
  return el('div', { class: `join-card${stamped ? ' stamped' : ''}` },
    el('p', { class: 'join-train' }, t('join.train', { time: time(visit.trainIn), station })),
    el('p', { class: 'join-when' }, el('span', {}, t('join.here')), el('span', { class: 'sr' }, time(visit.expected)), flaps.node),
    el('p', { class: 'join-group' }, group(visit.people)),
    stamped && el('p', { class: 'stamp' }, icon('check'), stampText()));
}

const stampText = () => t(live && news?.step === 'ready' ? 'cafeReady' : live && news?.step !== 'left' ? 'join.onTrain' : 'onBoard');
const newsText = () => (news.step === 'boarding' ? t('join.soFar', { people: group(news.people) }) : t(`join.${news.step}`));

// How far is the big screen? Asked every few seconds while this phone is looking.
async function follow() {
  await askHowFar();
  setTimeout(follow, 2000 + Math.random() * 1000); // not a whole hall in the same moment
}

async function askHowFar() {
  if (sent && !busy && !document.hidden) {
    const { id } = sent, was = JSON.stringify(news), step = news?.step;
    try {
      const answer = await post.journey(id);
      if (sent?.id === id && !busy) {
        lost = 0;
        news = { step: answer.step, people: answer.people };
        if (news.step === 'ready' && step !== 'ready') navigator.vibrate?.([120, 80, 200]);
        if (JSON.stringify(news) !== was) update(step !== news.step);
      }
    } catch (error) {
      if (sent?.id === id && !busy) {
        // Our server started again: get back on the same train, with the same secret number, so nobody counts twice.
        if (error.why === 'gone') { lost ||= Date.now(); await post.send(sent.visit).then(() => post.journey(id)).catch(again => { error = again; }); }
        // the demo started again, or its screen has been gone for a while
        if (sent?.id === id && !busy && (error.why === 'again' || (error.why === 'gone' && Date.now() - lost > GIVE_UP))) { sent = news = null; lost = 0; keep(null); draw(); }
      }
    }
  }
}

// Only the line of news, unless something really happened: the stamp must not bounce every time somebody gets on.
function update(all) {
  const line = $('body').querySelector('.join-news');
  if (all || !line) draw(); else line.textContent = newsText();
}

async function send() {
  const plan = !busy && nextTrain(place, data, clock(), people);
  if (!plan) return;
  const visit = makeVisit({ id: trying ??= newId(), place: place.id, trip: plan.trip, begin: plan.begin, demo: true });
  busy = true;
  why = null;
  draw('send');
  try {
    for (let tries = 1; ; tries++) {
      try { await post.send(visit, link.get('door')); break; } catch (error) {
        // a whole hall taps at once: wait a moment and try again, instead of asking them to
        if (error.why === 'again') { visit.id = trying = newId(); continue; }
        if (!live || tries >= ({ busy: TRIES, gone: BACK, offline: LOST }[error.why] ?? 0)) throw error;
        await new Promise(done => setTimeout(done, 1000 + Math.random() * 2000));
      }
    }
    sent = { id: visit.id, visit };
    trying = null;
    news = null;
    keep(sent);
    $('say').textContent = stampText();
    if (!live) saveForLater(); // 150 phones saving the whole app at once would fill the hall's Wi-Fi
  } catch (error) { why = error.why; }
  busy = false;
  draw(sent ? null : 'send');
  if (sent && live) askHowFar(); // at once: our server counts a phone when it asks
  if (sent) $('body').querySelector('.link')?.focus();
}

async function cancel() {
  if (busy) return;
  busy = true;
  try {
    await post.cancel(sent.visit);
    sent = null;
    news = null;
    keep(null);
    $('say').textContent = t('cancelled');
  } catch (error) { why = error.why; }
  busy = false;
  draw('send');
}

function setLang(lang) {
  setLanguage(lang);
  save('joinLang', lang);
  draw();
}

async function start() {
  setLanguage(params.get('lang') ?? load('joinLang') ?? (navigator.language?.startsWith('ar') ? 'ar' : 'en'));
  startDemo(); // the example's pretend clock, the same as the stage's board starts with
  // the stage sends its language choice to its pages
  addEventListener('message', event => {
    if (event.source !== window && event.data?.type === 'lang' && ['en', 'ar'].includes(event.data.lang)) setLang(event.data.lang);
  });
  $('lang').addEventListener('click', () => {
    setLang(language() === 'en' ? 'ar' : 'en');
    parent.postMessage({ type: 'lang', lang: language() }, '*');
    $('lang').focus();
  });
  opened = now();
  const loaded = await loadData({ extras: false }).catch(() => null);
  data = loaded && (isDemo ? withExample(loaded) : loaded);
  place = isDemo ? exampleCafe : loaded?.places.find(p => p.id === link.get('place')) ?? null;
  if (place && !isDemo && !link.get('door')) place = null; // without the code from the QR code, the board would say no
  if (place) {
    const saved = kept();
    if (saved?.visit?.date === cafeNow(now()).date) sent = saved;
  }
  draw();
  if (live) follow();
  started();
  setInterval(() => { if (!busy && !sent && !document.activeElement?.closest('#body')) draw(); }, 30000); // the next train moves on
}

// The copy that works with no signal is big, so it waits until this phone has sent its tap.
const saveForLater = () => navigator.serviceWorker?.register('sw.js').catch(() => {});

start();
