// "I'm coming": tell a cafe when to expect you. Its screen is the Visitor Board.
// You always see exactly what will be sent, and nothing is sent until you press Send.
import { el, icon } from './dom.js';
import { t, pick, dateText, language, peopleText } from './words.js';
import { now } from './clock.js';
import { dubaiMinutes } from './time.js';
import { isDemo, load, save, storage } from './store.js';
import { comfyPlan } from './planner.js';
import { boardSays, byCar, cafeNow, canReceive, makeVisit, newId, sentEntry } from './visits.js';
import { isAlone, post } from './post.js';
import { isDayOf } from './live.js';
import { MOST } from './rules.js';
import { time } from './screen-day.js';
import { timeFlaps } from './flaps.js';
import { makeSound } from './sound.js';
import { followOwners } from './owner-news.js';
import { loadReviews, reviewCard } from './reviews.js';
import { notSent } from './not-sent.js';

// A quiet "sent" sound, only after a real press of Send (the press is the tap browsers ask for before
// any sound). The app has no settings screen, so it follows a stored choice that starts on.
const sound = makeSound({ name: 'app', start: true, storage: isDemo ? null : storage(), framed: globalThis.top !== globalThis });

const ASK_AGAIN = 30000; // how long we believe the last answer about which boards are there
const NOBODY_AGAIN = 300000; // and an answer that no board is there, or no answer

let boards = [], asked = -Infinity; // the places whose board can receive a visit right now

// ---------- what the board says, and what your plan says ----------

// `maybe`: sent, but the answer got lost, so the cafe may have it. It counts once the cafe marked them, or once the
// place is out of the day: then it can still be cancelled. Until then "I'm coming" sends the same number again.
const sentTo = (app, id) => {
  const s = app.sent[id];
  return s?.visit ?? (s?.maybe && (s.came || !stopsNow(app).some(stop => stop.id === id)) ? s.maybe : null);
};
export const visitCame = (app, id) => app.sent[id]?.came === true;

// Your visit as it would be sent right now, or null if the place is not in your day.
function planned(app, id) {
  const stop = stopsNow(app).find(s => s.id === id);
  if (!stop) return null;
  return makeVisit({ id: app.sent[id]?.id ?? newId(), place: id, trip: app.trip(), begin: stop.begin, demo: isDemo });
}

// Once your day has started, "running late" moves the times, so they are the true ones.
function stopsNow(app) {
  const trip = app.trip(), { day } = app;
  if (!trip) return [];
  return isDayOf(day, trip, app.order) ? day.stops : comfyPlan(trip, app.order, app.data.plan).stops;
}

// Pressed Send with no signal, and nothing of theirs is on the board yet: it goes by itself (finishSends).
const waits = (app, id) => app.sent[id]?.wait === true && !app.sent[id].visit && asPressed(app.sent[id].maybe, planned(app, id));
// Still the trip they pressed Send for? A few minutes earlier or later is: then the phone offers to send the new time.
const asPressed = (a, b) => !!a && !!b && byCar(a) === byCar(b)
  && (byCar(a) ? ['date', 'people'] : ['date', 'people', 'trainIn', 'trainHome']).every(key => a[key] === b[key]);
const says = (app, id) => (visitCame(app, id) ? 'came' : waits(app, id) ? 'waiting' : boardSays(sentTo(app, id), planned(app, id)));
const groupText = n => peopleText(n);
const isOver = (app, id) => {
  const stop = stopsNow(app).find(s => s.id === id);
  return !stop || dubaiMinutes(now(), app.trip().date) > stop.leave;
};

export function forgetOldVisits(app) {
  const today = cafeNow(now()).date;
  for (const [id, { visit, maybe, came }] of Object.entries(app.sent)) {
    const kept = visit ?? maybe;
    if (kept ? kept.date < today : came) app.setSent(id, null);
  }
}

// The cafe can mark a visit as here while the phone is open. Follow that change, so the phone
// never offers "running late" or "cancel" for someone the cafe has already welcomed.
let following = false;
export function followVisits(app) {
  if (following || !post.follow) return;
  following = true;
  // The transport speaks in visit ids; the app keeps sent visits by place id.
  const known = Object.entries(app.sent).flatMap(([, sent]) =>
    sent?.id ? [{ id: sent.id, came: sent.came === true, ready: sent.ready === true }] : []);
  post.follow(({ id, came, ready = false }) => {
    const found = sentEntry(app.sent, id);
    if (!found) return;
    const [place, sent] = found;
    if (sent.came === came && !!sent.ready === ready) return;
    app.setSent(place, { ...sent, came, ready });
    dispatchEvent(new CustomEvent('liwa:visit', { detail: { id: place, came } }));
    app.redraw();
  }, known);
}

// Cancelled with no signal: the cafe still expects them, so the phone cancels it as soon as it can.
let finishing = false;
export async function finishCancels(app) {
  if (finishing) return;
  finishing = true;
  for (const [id, { cancel, visit: sure, maybe }] of Object.entries(app.sent)) {
    const visit = sure ?? maybe;
    if (!cancel || !visit) continue;
    try { await post.cancel(visit); } catch (error) {
      if (error.why === 'offline') break; // still no signal: the next time
      if (!app.sent[id]?.cancel || error.why !== 'came') continue; // a broken answer is not an answer: again the next time
      app.setSent(id, { ...app.sent[id], cancel: false });
      app.redraw();
      continue;
    }
    if (!app.sent[id]?.cancel) continue; // they pressed Send again meanwhile
    app.setSent(id, null);
    if ($open(id)) document.getElementById('sheet').close();
    app.redraw();
    app.toast(t('cancelled'));
  }
  finishing = false;
}

// Sent with no signal, somewhere in the desert: it goes as soon as there is one, exactly as they pressed it. Not if the
// place is out of their day by now, or the time has passed.
let sendingLate = false;
const turnedAway = new Map(); // id → how often our server was too busy: a full train stays full
export async function finishSends(app) {
  if (sendingLate || !app.trip()) return; // a train time being typed is not a change of mind
  sendingLate = true;
  try {
    for (const [id, { wait, maybe }] of Object.entries(app.sent)) {
      if (!wait || !maybe) continue;
      const today = cafeNow(now());
      const late = maybe.date < today.date || (maybe.date === today.date && maybe.expected < today.minutes);
      const plan = planned(app, id);
      if (late || !asPressed(maybe, plan)) { // it may have landed with its answer lost, so out of the day also means taken back
        app.setSent(id, { ...app.sent[id], wait: false, ...(!plan && !app.sent[id].visit && { cancel: true }) });
        app.redraw();
        if ((plan || late) && !(plan && asPressed(app.sent[id]?.visit, plan))) app.toast(`${app.placeName(id)}: ${t('notSent')}`);
        finishCancels(app);
        continue;
      }
      let why = null;
      try { await post.send(maybe); } catch (error) { why = error.unsure ? 'offline' : error.why; }
      if (why === 'offline') break; // the next time
      if (why === 'busy') {
        turnedAway.set(id, (turnedAway.get(id) ?? 0) + 1);
        if (turnedAway.get(id) < 4) continue;
      }
      turnedAway.delete(id);
      const entry = app.sent[id];
      if (!entry?.wait || entry.maybe !== maybe) { // they changed their mind while it was on its way
        const again = entry && !entry.cancel && (entry.visit || entry.maybe); // and sent it anew, on the same number
        if (!why && !again) { app.setSent(id, { ...entry, id: maybe.id, maybe, wait: false, cancel: true }); finishCancels(app); }
        continue;
      }
      if (why) app.setSent(id, { ...entry, wait: false, maybe: why === 'came' ? maybe : undefined });
      else app.setSent(id, { ...entry, visit: maybe, maybe: undefined, wait: false, ready: false });
      dispatchEvent(new CustomEvent('liwa:visit', { detail: { id } }));
      app.redraw();
      if (why !== 'came') app.toast(why ? `${app.placeName(id)}: ${t('notSent')}` : t('sentLate', { place: app.placeName(id) }));
    }
  } finally { sendingLate = false; }
}

// "End my trip": no cafe should go on expecting them. A visit whose time has passed stays: they may well have been there.
// Gives back what could not be cancelled yet.
export async function cancelAhead(app) {
  const today = cafeNow(now());
  for (const [id, entry] of Object.entries(app.sent)) {
    const visit = entry.visit ?? entry.maybe;
    if (!visit || entry.came || visit.date < today.date || (visit.date === today.date && visit.expected < today.minutes)) continue;
    app.setSent(id, { ...entry, wait: false, cancel: true });
  }
  await finishCancels(app);
  return Object.fromEntries(Object.entries(app.sent).filter(([, entry]) => entry.cancel));
}
const $open = id => document.querySelector(`#sheet[open] .coming-sheet[data-place="${id}"]`);

// Ask our server which boards are there. An owner who said yes since this version of the app was made is
// only known there, so the answer also marks their place as agreed. No server, or no signal: no button.
export async function findBoards(app) {
  if (isDemo || Date.now() - asked < (boards.length ? ASK_AGAIN : NOBODY_AGAIN)) return;
  asked = Date.now();
  const before = boards.join();
  const answer = await post.boards();
  // No signal is not "nobody has joined": keep what we knew, so the button is still there on the train.
  if (answer.failed) boards = boards.length ? boards : load('boards') ?? [];
  else { boards = answer; save('boards', [...boards]); }
  for (const place of app.data.places) if (boards.includes(place.id)) place.ownerAgreed = true;
  followOwners(app);
  const fresh = boards.length > 0 && await loadReviews();
  if ((fresh || boards.join() !== before) && app.screen === 'day') app.redraw();
}

// ---------- on My day ----------

// Can this place's screen show your visit? (Only places whose owner agreed, or the demo's cafe.)
// More than MOST of you: a call, not a tap.
export const canTell = (app, place) => app.form.people <= MOST && canReceive(place, { demo: isDemo, boards }) && !isOver(app, place.id);

// The line under a place: the button, or what its board says now.
export function comingRow(app, place) {
  findBoards(app);
  const state = says(app, place.id);
  const open = () => comingSheet(app, place);
  if (state === 'came') {
    return el('div', { class: 'told came' },
      el('p', {}, icon('check'), el('span', {}, t('visitCame'))), reviewFor(app, place.id));
  }
  if (state === 'same') {
    const { people, expected } = sentTo(app, place.id);
    const { ready } = app.sent[place.id]; // the cafe has answered this train
    return el('div', { class: `told${ready ? ' ready' : ''}` },
      el('p', {}, icon('check'), el('span', {}, t(ready ? 'cafeReady' : 'onBoard'), el('small', {}, app.sent[place.id].cancel ? t('cancelLater') : t('pair', { a: groupText(people), b: time(expected) })))),
      el('button', { class: 'plain', type: 'button', 'data-coming': place.id, onclick: open }, t('cancel')));
  }
  if (state === 'waiting') {
    return el('div', { class: 'told waiting' },
      el('p', {}, icon('clock'), el('span', {}, t('waiting'), el('small', {}, t('waitingWhy')))),
      el('button', { class: 'plain', type: 'button', 'data-coming': place.id, onclick: open }, t('dontSend')));
  }
  if (state === 'moved') {
    return el('div', { class: 'told' },
      el('p', { class: 'flag' }, t('stillSays', sentWords(app, place.id))),
      app.sent[place.id].wait && el('small', {}, `${t('waiting')}. ${t('waitingWhy')}`),
      app.form.people > MOST ? el('small', {}, t('car.more')) : el('button', { class: 'coming', type: 'button', 'data-coming': place.id, onclick: open }, icon('bell'), t('sendChange')));
  }
  if (!canTell(app, place)) return null;
  // The main thing to do on this stop, so it gets a box of its own and one line on what it does.
  return el('div', { class: 'invite' },
    el('button', { class: 'coming', type: 'button', 'data-coming': place.id, onclick: open }, icon('bell'), t('imComing')),
    el('p', {}, t('comingWhy')));
}

// "How was it?", once for each visit the cafe has marked as here
function reviewFor(app, id, after = () => {}) {
  const entry = app.sent[id];
  return entry && !entry.reviewed && reviewCard(entry.id, app.placeName(id), () => { app.setSent(id, { ...app.sent[id], reviewed: true }); after(); });
}

// The same on the Now screen: every place that marked you as here and has no review yet.
export const toReview = app => Object.keys(app.sent).filter(id => visitCame(app, id) && !app.sent[id].reviewed);
export const reviewAt = (app, id) => reviewFor(app, id);

function sentWords(app, id) {
  const { people, expected } = sentTo(app, id);
  return { people: groupText(people), time: time(expected) };
}

const placeOf = (app, id) => app.data.places.find(p => p.id === id) ?? { id, name: id };

// You told them, then took them out of your day: they still expect you.
export function lostVisits(app) {
  return Object.keys(app.sent).filter(id => says(app, id) === 'gone').map(id => el('div', { class: 'told lost' },
    el('p', { class: 'flag' }, t('stillExpects', { place: app.placeName(id) })),
    el('button', { class: 'plain', type: 'button', 'data-coming': id, onclick: () => comingSheet(app, placeOf(app, id)) }, icon('close'), t('cancelVisit'))));
}

// ---------- on the Now screen ----------

// Running late? One press tells the cafe. What still waits for a signal says so here too.
export function boardNews(app) {
  return Object.keys(app.sent).map(id => {
    const state = says(app, id), place = placeOf(app, id), { wait, cancel } = app.sent[id];
    const later = cancel && ['same', 'moved', 'gone'].includes(state) ? 'cancel' : state === 'waiting' || (wait && state === 'moved') ? 'send' : null;
    if (later) return el('button', { class: 'second news', type: 'button', 'data-coming': id, onclick: () => comingSheet(app, place) }, icon('clock'), notSent(later, pick(place.name)));
    if (state !== 'moved' && state !== 'gone') return null;
    const words = state === 'gone' ? t('tellNotComing', { place: pick(place.name) })
      : t('tellNewTime', { place: pick(place.name), time: time(planned(app, id).expected) });
    return el('button', { class: 'second news', type: 'button', 'data-coming': id, onclick: () => comingSheet(app, place) }, icon('bell'), words);
  }).filter(Boolean);
}

// ---------- the sheet ----------

// What will land on the cafe's board, drawn like a piece of that board.
function card(visit, stamped, came = false, ready = false) {
  const flaps = timeFlaps();
  flaps.set(visit.expected);
  return el('div', { class: `card${stamped ? ' stamped' : ''}` },
    el('p', { class: 'card-date' }, dateText(visit.date)),
    el('p', { class: 'card-when' }, el('span', {}, t('hereAround')), el('span', { class: 'sr' }, time(visit.expected)), flaps.node),
    el('dl', {}, [['people', groupText(visit.people)], ...(byCar(visit) ? [] : [['trainIn', time(visit.trainIn)], ['trainBack', time(visit.trainHome)]])]
      .map(([word, value]) => el('div', {}, el('dt', {}, t(`card.${word}`)), el('dd', {}, value)))),
    stamped && el('p', { class: 'stamp' }, icon('check'), t(came ? 'hereNow' : ready ? 'cafeReady' : 'onBoard')));
}

export function comingSheet(app, place) {
  app.redoSheet = () => comingSheet(app, place); // in the other language, if it changes while open
  const { id } = place;
  const body = el('div', { class: 'coming-sheet', 'data-place': id }), status = el('div', { role: 'status' });
  const box = app.sheet(pick(place.name), body);
  let busy = false, lastWhy = null;

  box.addEventListener('close', () => document.querySelector(`[data-coming="${id}"]`)?.focus({ preventScroll: true }), { once: true });
  // the cafe may mark them here while this sheet is open
  const changed = event => { if (event.detail?.id === id) draw(); };
  addEventListener('liwa:visit', changed);
  box.addEventListener('close', () => removeEventListener('liwa:visit', changed), { once: true });

  const button = (word, cls, action) => el('button', { class: cls, type: 'button', onclick: action }, t(word));
  const failed = (word, why) => status.replaceChildren(el('div', { class: 'failed' },
    el('p', {}, t(why === 'came' ? 'alreadyCame' : word), ' ', why === 'nobody' ? t('noBoard') : why === 'came' ? '' : t('noReach')),
    why === 'nobody' && el('a', { class: 'tell', href: `board.html${location.search}`, target: '_blank' }, icon('go'), t('openExample'))));

  // One thing at a time: while we wait for an answer, every button is off.
  async function attempt(word, pressed, action) {
    if (busy) return false;
    busy = true;
    status.replaceChildren();
    const words = pressed.textContent;
    pressed.textContent = t('sending');
    body.querySelectorAll('button').forEach(b => { b.disabled = true; });
    try { await action(); return true; } catch (error) {
      lastWhy = error.unsure ? 'offline' : error.why;
      failed(word, error.why);
      pressed.textContent = word === 'notSent' && error.why !== 'came' ? t('retry') : words;
      body.querySelectorAll('button').forEach(b => { b.disabled = false; });
      pressed.focus();
      return false;
    } finally { busy = false; }
  }

  async function send(e) {
    if (e.isTrusted) sound.unlock(); // a script's click (the demo's) is not somebody pressing
    const visit = planned(app, id), seen = app.sent[id];
    app.setSent(id, { ...seen, id: visit.id, visit: seen?.visit ?? null, maybe: visit, cancel: false, wait: !isDemo }); // keep the number first, so trying again can never make two
    if (!await attempt('notSent', e.currentTarget, () => post.send(visit))) {
      if (lastWhy === 'offline') { app.setSent(id, { ...app.sent[id], wait: true }); app.redraw(); draw(); box.querySelector('.sheet-close').focus(); return; }
      app.setSent(id, { ...app.sent[id], wait: false, ...(lastWhy !== 'came' && { maybe: seen?.maybe }) }); // a clear no: it is not on their board
      return;
    }
    app.setSent(id, { ...app.sent[id], id: visit.id, visit, maybe: undefined, cancel: false, wait: false, ready: false });
    sound.play('success');
    app.redraw();
    draw(true);
  }

  async function cancel(e) {
    if (!await attempt('notCancelled', e.currentTarget, () => post.cancel(sentTo(app, id)))) {
      if (lastWhy !== 'offline') return;
      app.setSent(id, { ...app.sent[id], cancel: true, wait: false }); // finishCancels() sends it when there is a connection
      status.replaceChildren(el('div', { class: 'failed' }, el('p', {}, t('cancelLater'))));
      app.redraw();
      return;
    }
    app.setSent(id, null);
    app.redraw();
    box.close();
    app.toast(t('cancelled'));
  }

  function dontSend() { // it may have landed all the same, so take it back too
    app.setSent(id, { ...app.sent[id], wait: false, cancel: true });
    box.close();
    app.redraw();
    finishCancels(app);
  }

  function draw(justSent = false) {
    const state = says(app, id), sent = sentTo(app, id), plan = planned(app, id);
    const small = (...text) => el('p', { class: 'quiet' }, ...text);
    body.classList.toggle('just-sent', justSent);
    status.replaceChildren();
    if (state === 'nothing') {
      body.replaceChildren(el('p', { class: 'intro' }, t('onlyThis')), card(plan), status, button('send', 'big', send), small(t('nothingElse')));
    } else if (state === 'waiting') {
      status.replaceChildren(el('p', { class: 'waiting' }, icon('clock'), el('span', {}, t('waiting'), el('small', {}, t('waitingWhy')))));
      body.replaceChildren(card(app.sent[id].maybe), status, button('retry', 'big', send), button('dontSend', 'link wide', dontSend));
    } else if (state === 'moved') {
      if (app.sent[id].wait) status.replaceChildren(el('p', { class: 'waiting' }, icon('clock'), el('span', {}, t('waiting'), el('small', {}, t('waitingWhy')))));
      body.replaceChildren(el('p', { class: 'intro' }, t('stillSays', sentWords(app, id))), card(plan), status, button('sendChange', 'big', send),
        button('cancelVisit', 'link wide', cancel));
    } else if (state === 'gone') {
      body.replaceChildren(el('p', { class: 'intro' }, t('stillExpects', { place: pick(place.name) })), card(sent), status, button('cancelVisit', 'big', cancel));
    } else if (state === 'came') {
      body.replaceChildren(card(sent, true, true), status, reviewFor(app, id, () => app.redraw()) || small(t('alreadyCame')));
    } else if (state === 'same') {
      body.replaceChildren(card(sent, true, false, app.sent[id].ready), status,
        isAlone ? el('a', { class: 'big', href: `board.html?demo=1&lang=${language()}`, target: '_blank' }, t('openExample')) : small(t('notBooking')), button('cancelVisit', 'link wide', cancel));
      if (justSent) { status.replaceChildren(el('p', { class: 'sr' }, t('onBoard'))); box.querySelector('.sheet-close').focus(); }
    } else box.close();
  }
  draw();
}
